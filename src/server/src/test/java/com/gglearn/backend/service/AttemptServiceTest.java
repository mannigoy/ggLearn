package com.gglearn.backend.service;

import com.gglearn.backend.dto.AttemptRequest;
import com.gglearn.backend.dto.AttemptResponse;
import com.gglearn.backend.dto.AuthUser;
import com.gglearn.backend.entity.Attempt;
import com.gglearn.backend.entity.Question;
import com.gglearn.backend.entity.Quiz;
import com.gglearn.backend.exception.ApiException;
import com.gglearn.backend.repository.AttemptRepository;
import com.gglearn.backend.repository.CourseRepository;
import com.gglearn.backend.repository.EnrollmentRepository;
import com.gglearn.backend.repository.QuestionRepository;
import com.gglearn.backend.repository.QuizRepository;
import com.gglearn.backend.repository.UserRepository;
import com.google.cloud.Timestamp;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;
import tools.jackson.databind.json.JsonMapper;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static com.gglearn.backend.service.Fixtures.assertStatus;
import static com.gglearn.backend.service.Fixtures.course;
import static com.gglearn.backend.service.Fixtures.user;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyMap;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AttemptServiceTest {

	private final CourseRepository courses = mock(CourseRepository.class);
	private final EnrollmentRepository enrollments = mock(EnrollmentRepository.class);
	private final UserRepository users = mock(UserRepository.class);
	private final QuizRepository quizzes = mock(QuizRepository.class);
	private final QuestionRepository questions = mock(QuestionRepository.class);
	private final AttemptRepository attempts = mock(AttemptRepository.class);
	private final AttemptService service = new AttemptService(attempts, quizzes, questions,
			new CourseAccess(courses, enrollments), new UserService(users));

	private static final AuthUser STUDENT = new AuthUser("s-1", "s1@example.com");
	private static final AuthUser TEACHER = new AuthUser("t-1", "t1@example.com");
	private static final AuthUser ADMIN = new AuthUser("a-1", "a1@example.com");

	/** What the repository holds; `create` appends, `findById` and `findWhere` read from it. */
	private final List<Attempt> stored = new ArrayList<>();

	@BeforeEach
	void setUp() {
		when(users.findById("s-1")).thenReturn(Optional.of(user("s-1", "student")));
		when(users.findById("t-1")).thenReturn(Optional.of(user("t-1", "teacher")));
		when(users.findById("a-1")).thenReturn(Optional.of(user("a-1", "admin")));
		when(courses.findById("c-1")).thenReturn(Optional.of(course("c-1", "t-1")));
		when(enrollments.exists("c-1", "s-1")).thenReturn(true);
		when(quizzes.findById("z-1")).thenReturn(Optional.of(quiz(1L)));
		when(questions.findWhere("quizId", "z-1")).thenReturn(List.of(
				question("q1", List.of("Seeds", "Rocks"), "Seeds"),
				question("q2", List.of("Sun", "Water"), "Water")));
		when(attempts.create(anyMap())).thenAnswer((call) -> {
			Map<String, Object> fields = call.getArgument(0);
			Attempt attempt = fromFields("new-" + stored.size(), fields, 100 + stored.size());
			stored.add(attempt);
			return attempt.getId();
		});
		when(attempts.findById(any())).thenAnswer((call) ->
				stored.stream().filter((a) -> a.getId().equals(call.getArgument(0))).findFirst());
		when(attempts.findWhere("studentUid", "s-1")).thenAnswer((call) -> new ArrayList<>(stored));
	}

	private static Quiz quiz(Long passingScore) {
		Quiz quiz = new Quiz();
		quiz.setId("z-1");
		quiz.setCourseId("c-1");
		quiz.setLessonId("l-1");
		quiz.setTitle("Plants check");
		quiz.setPassingScore(passingScore);
		return quiz;
	}

	private static Question question(String id, List<String> choices, String answer) {
		Question question = new Question();
		question.setId(id);
		question.setQuizId("z-1");
		question.setCourseId("c-1");
		question.setQuestionText("Question " + id);
		question.setChoices(choices);
		question.setCorrectAnswer(answer);
		return question;
	}

	@SuppressWarnings("unchecked")
	private static Attempt fromFields(String id, Map<String, Object> fields, long seconds) {
		Attempt attempt = new Attempt();
		attempt.setId(id);
		attempt.setStudentUid((String) fields.get("studentUid"));
		attempt.setQuizId((String) fields.get("quizId"));
		attempt.setLessonId((String) fields.get("lessonId"));
		attempt.setCourseId((String) fields.get("courseId"));
		attempt.setAnswers((Map<String, String>) fields.get("answers"));
		attempt.setResults((Map<String, Boolean>) fields.get("results"));
		attempt.setScore((Long) fields.get("score"));
		attempt.setTotal((Long) fields.get("total"));
		attempt.setPassingScore((Long) fields.get("passingScore"));
		attempt.setPassed((Boolean) fields.get("passed"));
		attempt.setCreatedAt(Timestamp.ofTimeSecondsAndNanos(seconds, 0));
		return attempt;
	}

	private static Attempt pastAttempt(String id, long score, long total, long seconds) {
		Attempt attempt = new Attempt();
		attempt.setId(id);
		attempt.setStudentUid("s-1");
		attempt.setQuizId("z-1");
		attempt.setScore(score);
		attempt.setTotal(total);
		attempt.setPassingScore(1L);
		attempt.setPassed(score >= 1);
		attempt.setResults(Map.of());
		attempt.setCreatedAt(Timestamp.ofTimeSecondsAndNanos(seconds, 0));
		return attempt;
	}

	private static AttemptRequest answers(Map<String, String> answers) {
		return new AttemptRequest(answers);
	}

	private static void assertBadRequest(String message, org.assertj.core.api.ThrowableAssert.ThrowingCallable call) {
		assertThatThrownBy(call).isInstanceOfSatisfying(ApiException.class, (e) -> {
			assertThat(e.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
			assertThat(e.getMessage()).isEqualTo(message);
		});
	}

	@Test
	void teacherCannotSubmit() {
		assertThatThrownBy(() -> service.submit(TEACHER, "z-1", answers(Map.of("q1", "Seeds", "q2", "Sun"))))
				.isInstanceOfSatisfying(ApiException.class, (e) -> {
					assertThat(e.getStatus()).isEqualTo(HttpStatus.FORBIDDEN);
					assertThat(e.getMessage()).isEqualTo("Only students can take quizzes.");
				});
		verify(attempts, never()).create(anyMap());
	}

	@Test
	void adminCannotSubmit() {
		assertStatus(HttpStatus.FORBIDDEN, () -> service.submit(ADMIN, "z-1", answers(Map.of("q1", "Seeds", "q2", "Sun"))));
		verify(attempts, never()).create(anyMap());
	}

	@Test
	void studentNotEnrolledCannotSubmit() {
		when(enrollments.exists("c-1", "s-1")).thenReturn(false);

		assertStatus(HttpStatus.FORBIDDEN, () -> service.submit(STUDENT, "z-1", answers(Map.of("q1", "Seeds", "q2", "Sun"))));
		verify(attempts, never()).create(anyMap());
	}

	@Test
	void quizWithNoQuestionsIs400() {
		when(questions.findWhere("quizId", "z-1")).thenReturn(List.of());

		assertBadRequest("This quiz has no questions yet.", () -> service.submit(STUDENT, "z-1", answers(Map.of())));
	}

	@Test
	void missingQuestionMeansTheQuizChanged() {
		assertBadRequest("This quiz has changed. Reload it and try again.",
				() -> service.submit(STUDENT, "z-1", answers(Map.of("q1", "Seeds"))));
	}

	@Test
	void extraQuestionMeansTheQuizChanged() {
		assertBadRequest("This quiz has changed. Reload it and try again.",
				() -> service.submit(STUDENT, "z-1", answers(Map.of("q1", "Seeds", "q2", "Sun", "q9", "Sun"))));
	}

	@Test
	void answerThatIsNotAChoiceIs400() {
		assertBadRequest("Pick one of the choices.",
				() -> service.submit(STUDENT, "z-1", answers(Map.of("q1", "Seeds", "q2", "Moon"))));
		verify(attempts, never()).create(anyMap());
	}

	@Test
	@SuppressWarnings("unchecked")
	void marksTrimmedAnswersAndStoresTheAttempt() {
		AttemptResponse response = service.submit(STUDENT, "z-1", answers(Map.of("q1", " Seeds ", "q2", "Sun")));

		assertThat(response.score()).isEqualTo(1);
		assertThat(response.total()).isEqualTo(2);
		assertThat(response.passingScore()).isEqualTo(1);
		assertThat(response.passed()).isTrue();
		assertThat(response.results()).containsExactlyInAnyOrderEntriesOf(Map.of("q1", true, "q2", false));

		ArgumentCaptor<Map<String, Object>> saved = ArgumentCaptor.forClass(Map.class);
		verify(attempts).create(saved.capture());
		assertThat(saved.getValue())
				.containsEntry("studentUid", "s-1")
				.containsEntry("quizId", "z-1")
				.containsEntry("lessonId", "l-1")
				.containsEntry("courseId", "c-1")
				.containsEntry("answers", Map.of("q1", "Seeds", "q2", "Sun"));
	}

	@Test
	void belowPassingScoreIsNotPassed() {
		when(quizzes.findById("z-1")).thenReturn(Optional.of(quiz(2L)));

		AttemptResponse response = service.submit(STUDENT, "z-1", answers(Map.of("q1", "Seeds", "q2", "Sun")));

		assertThat(response.passed()).isFalse();
	}

	@Test
	void missingPassingScoreMeansAllCorrect() {
		when(quizzes.findById("z-1")).thenReturn(Optional.of(quiz(null)));

		AttemptResponse response = service.submit(STUDENT, "z-1", answers(Map.of("q1", "Seeds", "q2", "Water")));

		assertThat(response.passingScore()).isEqualTo(2);
		assertThat(response.passed()).isTrue();
	}

	@Test
	void passingScoreAboveQuestionCountIsCappedSoAPerfectScorePasses() {
		when(quizzes.findById("z-1")).thenReturn(Optional.of(quiz(3L)));

		AttemptResponse response = service.submit(STUDENT, "z-1", answers(Map.of("q1", "Seeds", "q2", "Water")));

		assertThat(response.passingScore()).isEqualTo(2);
		assertThat(response.passed()).isTrue();
	}

	@Test
	void responseNeverCarriesAnswers() {
		AttemptResponse response = service.submit(STUDENT, "z-1", answers(Map.of("q1", "Seeds", "q2", "Sun")));

		String json = JsonMapper.builder().build().writeValueAsString(response);
		assertThat(json).doesNotContain("correctAnswer").doesNotContain("answers").doesNotContain("Water");
	}

	@Test
	void bestIncludesEarlierAttempts() {
		stored.add(pastAttempt("old", 2, 2, 10));

		AttemptResponse response = service.submit(STUDENT, "z-1", answers(Map.of("q1", "Seeds", "q2", "Sun")));

		assertThat(response.best()).isEqualTo(new AttemptResponse.Best(2, 2));
	}

	@Test
	void bestIsThisAttemptWhenItIsTheFirst() {
		AttemptResponse response = service.submit(STUDENT, "z-1", answers(Map.of("q1", "Seeds", "q2", "Sun")));

		assertThat(response.best()).isEqualTo(new AttemptResponse.Best(1, 2));
	}

	@Test
	void mineListsNewestFirstWithoutBest() {
		stored.add(pastAttempt("early", 1, 2, 10));
		stored.add(pastAttempt("late", 2, 2, 20));

		List<AttemptResponse> mine = service.mine(STUDENT, "z-1");

		assertThat(mine).extracting(AttemptResponse::id).containsExactly("late", "early");
		assertThat(mine).allSatisfy((a) -> assertThat(a.best()).isNull());
	}

	@Test
	void mineSkipsOtherQuizzes() {
		Attempt other = pastAttempt("other", 1, 1, 30);
		other.setQuizId("z-2");
		stored.add(other);
		stored.add(pastAttempt("mine", 1, 2, 10));

		assertThat(service.mine(STUDENT, "z-1")).extracting(AttemptResponse::id).containsExactly("mine");
	}

	@Test
	void mineNeedsMembership() {
		when(enrollments.exists("c-1", "s-1")).thenReturn(false);

		assertStatus(HttpStatus.FORBIDDEN, () -> service.mine(STUDENT, "z-1"));
	}
}
