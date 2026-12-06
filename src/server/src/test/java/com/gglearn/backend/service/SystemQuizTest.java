package com.gglearn.backend.service;

import com.gglearn.backend.dto.AttemptRequest;
import com.gglearn.backend.dto.AuthUser;
import com.gglearn.backend.dto.QuestionRequest;
import com.gglearn.backend.dto.QuestionResponse;
import com.gglearn.backend.dto.QuizRequest;
import com.gglearn.backend.dto.QuizResponse;
import com.gglearn.backend.dto.TopicMastery;
import com.gglearn.backend.entity.Attempt;
import com.gglearn.backend.entity.Question;
import com.gglearn.backend.entity.Quiz;
import com.gglearn.backend.exception.ApiException;
import com.gglearn.backend.repository.AttemptRepository;
import com.gglearn.backend.repository.CourseRepository;
import com.gglearn.backend.repository.EnrollmentRepository;
import com.gglearn.backend.repository.LessonRepository;
import com.gglearn.backend.repository.QuestionRepository;
import com.gglearn.backend.repository.QuizRepository;
import com.gglearn.backend.repository.UserRepository;
import com.gglearn.backend.service.SystemQuizzes.SystemQuiz;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static com.gglearn.backend.service.Fixtures.course;
import static com.gglearn.backend.service.Fixtures.user;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyMap;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** GG Learn (system-made) quizzes: content, seeding, who may see, change and take them, and mastery. */
class SystemQuizTest {

	private final CourseRepository courses = mock(CourseRepository.class);
	private final EnrollmentRepository enrollments = mock(EnrollmentRepository.class);
	private final UserRepository users = mock(UserRepository.class);
	private final QuizRepository quizzes = mock(QuizRepository.class);
	private final QuestionRepository questions = mock(QuestionRepository.class);
	private final LessonRepository lessons = mock(LessonRepository.class);
	private final AttemptRepository attempts = mock(AttemptRepository.class);
	private final CourseAccess access = new CourseAccess(courses, enrollments);
	private final UserService userService = new UserService(users);

	private final QuizService quizService = new QuizService(quizzes, questions, lessons, access, userService, attempts);
	private final QuestionService questionService = new QuestionService(questions, quizzes, access, userService);
	private final AttemptService attemptService = new AttemptService(attempts, quizzes, questions, access, userService);
	private final MasteryService masteryService = new MasteryService(attempts, enrollments, quizzes, questions, lessons, access, userService,
			mock(com.gglearn.backend.repository.ProgressRepository.class));

	private static final AuthUser STUDENT = new AuthUser("s-1", "s1@example.com");
	private static final AuthUser TEACHER = new AuthUser("t-1", "t1@example.com");
	private static final AuthUser ADMIN = new AuthUser("a-1", "a1@example.com");

	private final List<Attempt> stored = new ArrayList<>();

	@BeforeEach
	void setUp() {
		when(users.findById("s-1")).thenReturn(Optional.of(user("s-1", "student")));
		when(users.findById("t-1")).thenReturn(Optional.of(user("t-1", "teacher")));
		when(users.findById("a-1")).thenReturn(Optional.of(user("a-1", "admin")));
		when(quizzes.findById("system-life")).thenReturn(Optional.of(systemQuiz("system-life", "life")));
		when(quizzes.findWhere("system", true)).thenReturn(List.of(
				systemQuiz("system-life", "life"), systemQuiz("system-earth", "earth"), systemQuiz("system-physical", "physical")));
		when(questions.findWhere("quizId", "system-life")).thenReturn(List.of(
				question("system-life-q1", "Sunlight", List.of("Sunlight", "Sand")),
				question("system-life-q2", "Dog", List.of("Dog", "Frog"))));
		when(questions.findWhere("quizId", "system-earth")).thenReturn(List.of(question("system-earth-q1", "Magma", List.of("Magma", "Ice"))));
		when(questions.findWhere("quizId", "system-physical")).thenReturn(List.of());
		when(attempts.create(anyMap())).thenAnswer((call) -> {
			Map<String, Object> fields = call.getArgument(0);
			Attempt a = new Attempt();
			a.setId("new-" + stored.size());
			a.setStudentUid((String) fields.get("studentUid"));
			a.setQuizId((String) fields.get("quizId"));
			a.setScore((Long) fields.get("score"));
			a.setTotal((Long) fields.get("total"));
			a.setPassed((Boolean) fields.get("passed"));
			stored.add(a);
			return a.getId();
		});
		when(attempts.findById(anyString())).thenAnswer((call) ->
				stored.stream().filter((a) -> a.getId().equals(call.getArgument(0))).findFirst());
		when(attempts.findWhere("studentUid", "s-1")).thenAnswer((call) -> new ArrayList<>(stored));
	}

	private static Quiz systemQuiz(String id, String topic) {
		Quiz quiz = new Quiz();
		quiz.setId(id);
		quiz.setTitle("Check " + topic);
		quiz.setSystem(true);
		quiz.setTopic(topic);
		quiz.setPassingScore(1L);
		return quiz;
	}

	private static Question question(String id, String answer, List<String> choices) {
		Question q = new Question();
		q.setId(id);
		q.setQuizId(id.substring(0, id.lastIndexOf("-q")));
		q.setQuestionText("Question " + id);
		q.setChoices(choices);
		q.setCorrectAnswer(answer);
		q.setOrder(Long.parseLong(id.substring(id.lastIndexOf("-q") + 2)));
		return q;
	}

	private static Attempt attempt(String quizId, String courseId, long score, long total) {
		Attempt a = new Attempt();
		a.setStudentUid("s-1");
		a.setQuizId(quizId);
		a.setCourseId(courseId);
		a.setScore(score);
		a.setTotal(total);
		return a;
	}

	private static void assertForbiddenChange(org.assertj.core.api.ThrowableAssert.ThrowingCallable call) {
		assertThatThrownBy(call).isInstanceOfSatisfying(ApiException.class, (e) -> {
			assertThat(e.getStatus()).isEqualTo(HttpStatus.FORBIDDEN);
			assertThat(e.getMessage()).isEqualTo("GG Learn quizzes can’t be changed.");
		});
	}

	// Content

	@Test
	void contentHasFiveQuestionsForEachTopicWithTheAnswerAmongTheChoices() {
		List<SystemQuiz> all = SystemQuizzes.all();

		assertThat(all).extracting(SystemQuiz::topic).containsExactly("life", "earth", "physical");
		assertThat(all).extracting(SystemQuiz::id).containsExactly("system-life", "system-earth", "system-physical");
		for (SystemQuiz quiz : all) {
			assertThat(quiz.questions()).hasSize(5);
			assertThat(quiz.passingScore()).isBetween(1L, 5L);
			quiz.questions().forEach((q) -> {
				assertThat(q.choices()).contains(q.answer());
				assertThat(q.choices()).doesNotHaveDuplicates();
			});
		}
	}

	// Seeding

	@Test
	void seederCreatesOnlyWhatIsMissing() {
		when(quizzes.findById("system-life")).thenReturn(Optional.of(systemQuiz("system-life", "life")));
		when(quizzes.findById("system-earth")).thenReturn(Optional.empty());
		when(quizzes.findById("system-physical")).thenReturn(Optional.empty());
		when(questions.findById(anyString())).thenReturn(Optional.empty());
		when(questions.findById("system-life-q1")).thenReturn(Optional.of(new Question()));

		new SystemQuizSeeder(quizzes, questions).seed();

		ArgumentCaptor<Map<String, Object>> quizFields = ArgumentCaptor.forClass(Map.class);
		verify(quizzes, never()).createWithId(eq("system-life"), anyMap());
		verify(quizzes).createWithId(eq("system-earth"), quizFields.capture());
		verify(quizzes).createWithId(eq("system-physical"), anyMap());
		assertThat(quizFields.getValue()).containsEntry("system", true).containsEntry("topic", "earth");
		verify(questions, never()).createWithId(eq("system-life-q1"), anyMap());
		verify(questions).createWithId(eq("system-life-q2"), anyMap());
		verify(questions, times(14)).createWithId(anyString(), anyMap());
	}

	// Viewing

	@Test
	void anySignedInUserListsTheThreeSystemQuizzes() {
		List<QuizResponse> list = quizService.listSystem(TEACHER);

		assertThat(list).extracting(QuizResponse::topic).containsExactly("life", "earth", "physical");
		assertThat(list).allSatisfy((q) -> assertThat(q.system()).isTrue());
		assertThat(list.get(0).totalPoints()).isEqualTo(2);
	}

	@Test
	void unenrolledStudentCanOpenASystemQuizWithoutAnswers() {
		assertThat(quizService.get(STUDENT, "system-life").system()).isTrue();

		List<QuestionResponse> shown = questionService.list(STUDENT, "system-life");
		assertThat(shown).hasSize(2).allSatisfy((q) -> assertThat(q.correctAnswer()).isNull());
	}

	@Test
	void teachersDoNotSeeSystemAnswersButAdminsDo() {
		assertThat(questionService.list(TEACHER, "system-life")).allSatisfy((q) -> assertThat(q.correctAnswer()).isNull());
		assertThat(questionService.list(ADMIN, "system-life")).allSatisfy((q) -> assertThat(q.correctAnswer()).isNotNull());
	}

	// Changing

	@Test
	void nobodyCanChangeASystemQuizOrItsQuestions() {
		assertForbiddenChange(() -> quizService.update(ADMIN, "system-life", new QuizRequest("New", 1L)));
		assertForbiddenChange(() -> quizService.delete(ADMIN, "system-life"));
		assertForbiddenChange(() -> questionService.create(ADMIN, "system-life",
				new QuestionRequest("What?", List.of("A", "B"), "A", null)));
		when(questions.findById("system-life-q1")).thenReturn(Optional.of(question("system-life-q1", "Sunlight", List.of("Sunlight", "Sand"))));
		assertForbiddenChange(() -> questionService.update(ADMIN, "system-life-q1",
				new QuestionRequest("What?", List.of("A", "B"), "A", null)));
		assertForbiddenChange(() -> questionService.delete(ADMIN, "system-life-q1"));
		verify(quizzes, never()).deleteById(anyString());
		verify(questions, never()).deleteById(anyString());
	}

	// Taking

	@Test
	void unenrolledStudentCanSubmitAndTheAttemptCarriesTheTopic() {
		var response = attemptService.submit(STUDENT, "system-life",
				new AttemptRequest(Map.of("system-life-q1", "Sunlight", "system-life-q2", "Frog")));

		assertThat(response.score()).isEqualTo(1);
		ArgumentCaptor<Map<String, Object>> saved = ArgumentCaptor.forClass(Map.class);
		verify(attempts).create(saved.capture());
		Map<String, Object> fields = new HashMap<>(saved.getValue());
		assertThat(fields).containsEntry("topic", "life");
		assertThat(fields.get("courseId")).isNull();
		assertThat(fields.get("lessonId")).isNull();
	}

	@Test
	void teachersStillCannotSubmitSystemQuizzes() {
		assertThatThrownBy(() -> attemptService.submit(TEACHER, "system-life",
				new AttemptRequest(Map.of("system-life-q1", "Sunlight", "system-life-q2", "Dog"))))
				.isInstanceOfSatisfying(ApiException.class, (e) -> assertThat(e.getStatus()).isEqualTo(HttpStatus.FORBIDDEN));
	}

	// Mastery

	@Test
	void myMasteryCountsSystemQuizzesWithoutEnrolling() {
		when(enrollments.findWhere("studentUid", "s-1")).thenReturn(List.of());
		stored.add(attempt("system-life", null, 2, 2));

		List<TopicMastery> topics = masteryService.mine(STUDENT);

		TopicMastery life = topics.get(0);
		assertThat(life.topic()).isEqualTo("life");
		assertThat(life.percent()).isEqualTo(100);
		assertThat(life.quizzesAvailable()).isEqualTo(1);
		// Earth has a system quiz with questions; Physical's has none yet.
		assertThat(topics.get(1).quizzesAvailable()).isEqualTo(1);
		assertThat(topics.get(2).quizzesAvailable()).isZero();
	}

	@Test
	void courseMasteryIncludesTheSystemQuizForTheCourseTopic() {
		when(courses.findById("c-1")).thenReturn(Optional.of(course("c-1", "t-1")));
		var enrollment = new com.gglearn.backend.entity.Enrollment();
		enrollment.setCourseId("c-1");
		enrollment.setStudentUid("s-1");
		enrollment.setStudentName("Ana");
		when(enrollments.findWhere("courseId", "c-1")).thenReturn(List.of(enrollment));
		when(attempts.findWhere("quizId", "system-life")).thenReturn(List.of(attempt("system-life", null, 1, 2)));

		var rows = masteryService.course(TEACHER, "c-1");

		TopicMastery life = rows.get(0).topics().get(0);
		assertThat(life.percent()).isEqualTo(50);
		assertThat(life.quizzesAvailable()).isEqualTo(1);
	}
}
