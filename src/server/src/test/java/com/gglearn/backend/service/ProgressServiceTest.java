package com.gglearn.backend.service;

import com.gglearn.backend.dto.AuthUser;
import com.gglearn.backend.dto.ProgressResponse;
import com.gglearn.backend.dto.TicksRequest;
import com.gglearn.backend.entity.Attempt;
import com.gglearn.backend.entity.Experiment;
import com.gglearn.backend.entity.LessonProgress;
import com.gglearn.backend.entity.Lesson;
import com.gglearn.backend.entity.Question;
import com.gglearn.backend.entity.Quiz;
import com.gglearn.backend.exception.ApiException;
import com.gglearn.backend.repository.AttemptRepository;
import com.gglearn.backend.repository.CourseRepository;
import com.gglearn.backend.repository.EnrollmentRepository;
import com.gglearn.backend.repository.ExperimentRepository;
import com.gglearn.backend.repository.LessonRepository;
import com.gglearn.backend.repository.ProgressRepository;
import com.gglearn.backend.repository.QuestionRepository;
import com.gglearn.backend.repository.QuizRepository;
import com.gglearn.backend.repository.UserRepository;
import com.google.cloud.Timestamp;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.HttpStatus;

import java.util.ArrayList;
import java.util.HashMap;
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
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ProgressServiceTest {

	private final CourseRepository courses = mock(CourseRepository.class);
	private final EnrollmentRepository enrollments = mock(EnrollmentRepository.class);
	private final UserRepository users = mock(UserRepository.class);
	private final LessonRepository lessons = mock(LessonRepository.class);
	private final ExperimentRepository experiments = mock(ExperimentRepository.class);
	private final QuizRepository quizzes = mock(QuizRepository.class);
	private final QuestionRepository questions = mock(QuestionRepository.class);
	private final AttemptRepository attempts = mock(AttemptRepository.class);
	private final ProgressRepository progress = mock(ProgressRepository.class);
	private final ProgressService service = new ProgressService(progress, lessons, experiments, quizzes, questions,
			attempts, new CourseAccess(courses, enrollments), new UserService(users));

	private static final AuthUser STUDENT = new AuthUser("s-1", "s1@example.com");
	private static final AuthUser TEACHER = new AuthUser("t-1", "t1@example.com");
	private static final String DOC = "l-1_s-1";

	/** The stored progress document, or null when there is none yet. */
	private LessonProgress stored;

	@BeforeEach
	void setUp() {
		when(users.findById("s-1")).thenReturn(Optional.of(user("s-1", "student")));
		when(users.findById("t-1")).thenReturn(Optional.of(user("t-1", "teacher")));
		when(courses.findById("c-1")).thenReturn(Optional.of(course("c-1", "t-1")));
		when(enrollments.exists("c-1", "s-1")).thenReturn(true);
		Lesson lesson = new Lesson();
		lesson.setId("l-1");
		lesson.setCourseId("c-1");
		when(lessons.findById("l-1")).thenReturn(Optional.of(lesson));
		when(experiments.findById("e-1")).thenReturn(Optional.of(experiment("e-1", "l-1", 3)));
		when(experiments.findById("e-other")).thenReturn(Optional.of(experiment("e-other", "l-9", 3)));
		when(quizzes.findWhere("lessonId", "l-1")).thenReturn(List.of(quiz("z-1"), quiz("z-empty")));
		when(questions.findWhere("courseId", "c-1")).thenReturn(List.of(question("z-1")));
		when(attempts.findWhere("studentUid", "s-1")).thenReturn(List.of());

		when(progress.findById(DOC)).thenAnswer((call) -> Optional.ofNullable(stored));
		// Merge writes create the record when missing and merge nested ticks key by key, like Firestore.
		org.mockito.Mockito.doAnswer((call) -> {
			Map<String, Object> fields = call.getArgument(1);
			if (stored == null) stored = fromFields(Map.of());
			if (fields.containsKey("studentUid")) stored.setStudentUid((String) fields.get("studentUid"));
			if (fields.containsKey("courseId")) stored.setCourseId((String) fields.get("courseId"));
			if (fields.containsKey("ticks")) stored.getTicks().putAll(castTicks(fields.get("ticks")));
			if (fields.containsKey("completedAt")) stored.setCompletedAt((Timestamp) fields.get("completedAt"));
			return null;
		}).when(progress).merge(eq(DOC), anyMap());
	}

	private static Experiment experiment(String id, String lessonId, int steps) {
		Experiment experiment = new Experiment();
		experiment.setId(id);
		experiment.setLessonId(lessonId);
		List<String> list = new ArrayList<>();
		for (int i = 0; i < steps; i++) list.add("Step " + i);
		experiment.setSteps(list);
		return experiment;
	}

	private static Quiz quiz(String id) {
		Quiz quiz = new Quiz();
		quiz.setId(id);
		quiz.setCourseId("c-1");
		quiz.setLessonId("l-1");
		return quiz;
	}

	private static Question question(String quizId) {
		Question question = new Question();
		question.setQuizId(quizId);
		return question;
	}

	private static Attempt passed(String quizId, boolean passed) {
		Attempt attempt = new Attempt();
		attempt.setStudentUid("s-1");
		attempt.setQuizId(quizId);
		attempt.setPassed(passed);
		return attempt;
	}

	@SuppressWarnings("unchecked")
	private static Map<String, List<Long>> castTicks(Object ticks) {
		return new HashMap<>((Map<String, List<Long>>) ticks);
	}

	private static LessonProgress fromFields(Map<String, Object> fields) {
		LessonProgress p = new LessonProgress();
		p.setId(DOC);
		p.setStudentUid((String) fields.get("studentUid"));
		p.setLessonId((String) fields.get("lessonId"));
		p.setCourseId((String) fields.get("courseId"));
		p.setTicks(castTicks(fields.getOrDefault("ticks", Map.of())));
		p.setCompletedAt((Timestamp) fields.get("completedAt"));
		return p;
	}

	@Test
	void onlyStudentsTrackProgress() {
		assertStatus(HttpStatus.FORBIDDEN, () -> service.mine(TEACHER, "l-1"));
		assertStatus(HttpStatus.FORBIDDEN, () -> service.complete(TEACHER, "l-1"));
	}

	@Test
	void studentMustBeEnrolled() {
		when(enrollments.exists("c-1", "s-1")).thenReturn(false);
		assertStatus(HttpStatus.FORBIDDEN, () -> service.mine(STUDENT, "l-1"));
	}

	@Test
	void freshProgressIsEmptyAndListsUnpassedQuizzesWithQuestions() {
		ProgressResponse response = service.mine(STUDENT, "l-1");

		assertThat(response.lessonId()).isEqualTo("l-1");
		assertThat(response.ticks()).isEmpty();
		assertThat(response.completedAt()).isNull();
		assertThat(response.quizzesLeft()).containsExactly("z-1");
	}

	@Test
	void savesSortedUniqueTicks() {
		ProgressResponse response = service.saveTicks(STUDENT, "l-1", new TicksRequest("e-1", List.of(2, 0, 2)));

		assertThat(response.ticks()).containsEntry("e-1", List.of(0, 2));
		ArgumentCaptor<Map<String, Object>> written = ArgumentCaptor.forClass(Map.class);
		verify(progress).merge(eq(DOC), written.capture());
		assertThat(written.getValue()).containsEntry("studentUid", "s-1").containsEntry("courseId", "c-1")
				// Only this experiment's ticks are written, so a save for another experiment can't be undone.
				.containsEntry("ticks", Map.of("e-1", List.of(0L, 2L)));
		verify(progress, never()).createWithId(anyString(), anyMap());
		verify(progress, never()).update(anyString(), anyMap());
	}

	@Test
	void updatesTicksOfOneExperimentAndKeepsOthers() {
		service.saveTicks(STUDENT, "l-1", new TicksRequest("e-1", List.of(1)));
		stored.getTicks().put("e-old", List.of(0L));

		ProgressResponse response = service.saveTicks(STUDENT, "l-1", new TicksRequest("e-1", List.of()));

		assertThat(response.ticks()).containsEntry("e-1", List.of()).containsEntry("e-old", List.of(0));
	}

	@Test
	void stepOutsideTheExperimentIs400() {
		assertThatThrownBy(() -> service.saveTicks(STUDENT, "l-1", new TicksRequest("e-1", List.of(3))))
				.isInstanceOfSatisfying(ApiException.class,
						(e) -> assertThat(e.getMessage()).isEqualTo("That step isn’t in this experiment."));
		assertStatus(HttpStatus.BAD_REQUEST, () -> service.saveTicks(STUDENT, "l-1", new TicksRequest("e-1", List.of(-1))));
	}

	@Test
	void experimentFromAnotherLessonIs400() {
		assertStatus(HttpStatus.BAD_REQUEST, () -> service.saveTicks(STUDENT, "l-1", new TicksRequest("e-other", List.of(0))));
		verify(progress, never()).merge(anyString(), anyMap());
	}

	@Test
	void completeIsBlockedUntilEveryQuizWithQuestionsIsPassed() {
		when(attempts.findWhere("studentUid", "s-1")).thenReturn(List.of(passed("z-1", false)));

		assertThatThrownBy(() -> service.complete(STUDENT, "l-1"))
				.isInstanceOfSatisfying(ApiException.class, (e) -> {
					assertThat(e.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST);
					assertThat(e.getMessage()).isEqualTo("Pass every quiz in this lesson first.");
				});
		verify(progress, never()).merge(anyString(), anyMap());
	}

	@Test
	void completeWorksOncePassedAndIgnoresQuizzesWithoutQuestions() {
		when(attempts.findWhere("studentUid", "s-1")).thenReturn(List.of(passed("z-1", false), passed("z-1", true)));

		ProgressResponse response = service.complete(STUDENT, "l-1");

		assertThat(response.completedAt()).isNotNull();
		assertThat(response.quizzesLeft()).isEmpty();
	}

	@Test
	void completeIsIdempotentAndKeepsTheFirstDate() {
		when(attempts.findWhere("studentUid", "s-1")).thenReturn(List.of(passed("z-1", true)));
		var first = service.complete(STUDENT, "l-1").completedAt();

		var second = service.complete(STUDENT, "l-1").completedAt();

		assertThat(second).isEqualTo(first);
		verify(progress, org.mockito.Mockito.times(1)).merge(eq(DOC), any());
	}

	@Test
	void completedStaysCompletedWhenAQuizIsAddedLater() {
		when(attempts.findWhere("studentUid", "s-1")).thenReturn(List.of(passed("z-1", true)));
		service.complete(STUDENT, "l-1");
		when(quizzes.findWhere("lessonId", "l-1")).thenReturn(List.of(quiz("z-1"), quiz("z-new")));
		when(questions.findWhere("courseId", "c-1")).thenReturn(List.of(question("z-1"), question("z-new")));

		assertThat(service.complete(STUDENT, "l-1").completedAt()).isNotNull();
	}
}
