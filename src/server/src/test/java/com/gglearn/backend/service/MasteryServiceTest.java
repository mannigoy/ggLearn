package com.gglearn.backend.service;

import com.gglearn.backend.dto.AuthUser;
import com.gglearn.backend.dto.StudentMastery;
import com.gglearn.backend.dto.TopicMastery;
import com.gglearn.backend.entity.Attempt;
import com.gglearn.backend.entity.Enrollment;
import com.gglearn.backend.entity.Lesson;
import com.gglearn.backend.entity.Question;
import com.gglearn.backend.entity.Quiz;
import com.gglearn.backend.repository.AttemptRepository;
import com.gglearn.backend.repository.CourseRepository;
import com.gglearn.backend.repository.EnrollmentRepository;
import com.gglearn.backend.repository.LessonRepository;
import com.gglearn.backend.repository.QuestionRepository;
import com.gglearn.backend.repository.QuizRepository;
import com.gglearn.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Optional;

import static com.gglearn.backend.service.Fixtures.assertStatus;
import static com.gglearn.backend.service.Fixtures.course;
import static com.gglearn.backend.service.Fixtures.user;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class MasteryServiceTest {

	private final CourseRepository courses = mock(CourseRepository.class);
	private final EnrollmentRepository enrollments = mock(EnrollmentRepository.class);
	private final UserRepository users = mock(UserRepository.class);
	private final QuizRepository quizzes = mock(QuizRepository.class);
	private final QuestionRepository questions = mock(QuestionRepository.class);
	private final LessonRepository lessons = mock(LessonRepository.class);
	private final AttemptRepository attempts = mock(AttemptRepository.class);
	private final com.gglearn.backend.repository.ProgressRepository progress = mock(com.gglearn.backend.repository.ProgressRepository.class);
	private final MasteryService service = new MasteryService(attempts, enrollments, quizzes, questions, lessons,
			new CourseAccess(courses, enrollments), new UserService(users), progress);

	private static final AuthUser OWNER = new AuthUser("t-1", "t1@example.com");
	private static final AuthUser OTHER_TEACHER = new AuthUser("t-2", "t2@example.com");
	private static final AuthUser STUDENT = new AuthUser("s-1", "s1@example.com");

	@BeforeEach
	void setUp() {
		when(users.findById("t-1")).thenReturn(Optional.of(user("t-1", "teacher")));
		when(users.findById("t-2")).thenReturn(Optional.of(user("t-2", "teacher")));
		when(users.findById("s-1")).thenReturn(Optional.of(user("s-1", "student")));
		// Course c-1 is a Life Science course (Fixtures.course) owned by t-1.
		when(courses.findById("c-1")).thenReturn(Optional.of(course("c-1", "t-1")));
		when(lessons.findWhere("courseId", "c-1")).thenReturn(List.of(lesson("l-earth", "earth"), lesson("l-blank", " ")));
		when(quizzes.findWhere("courseId", "c-1")).thenReturn(List.of(quiz("z-earth", "c-1", "l-earth"), quiz("z-life", "c-1", "l-blank")));
		when(questions.findWhere("courseId", "c-1")).thenReturn(List.of(
				question("z-earth"), question("z-earth"), question("z-life"), question("z-life")));
	}

	private static Lesson lesson(String id, String topic) {
		Lesson lesson = new Lesson();
		lesson.setId(id);
		lesson.setCourseId("c-1");
		lesson.setTopic(topic);
		return lesson;
	}

	private static Quiz quiz(String id, String courseId, String lessonId) {
		Quiz quiz = new Quiz();
		quiz.setId(id);
		quiz.setCourseId(courseId);
		quiz.setLessonId(lessonId);
		return quiz;
	}

	private static Question question(String quizId) {
		Question question = new Question();
		question.setQuizId(quizId);
		return question;
	}

	private static Enrollment enrollment(String courseId, String uid, String name) {
		Enrollment enrollment = new Enrollment();
		enrollment.setCourseId(courseId);
		enrollment.setStudentUid(uid);
		enrollment.setStudentName(name);
		return enrollment;
	}

	private static Attempt attempt(String uid, String courseId, String quizId, long score, long total) {
		Attempt attempt = new Attempt();
		attempt.setStudentUid(uid);
		attempt.setCourseId(courseId);
		attempt.setQuizId(quizId);
		attempt.setScore(score);
		attempt.setTotal(total);
		return attempt;
	}

	private static TopicMastery topic(List<TopicMastery> all, String topic) {
		return all.stream().filter((t) -> t.topic().equals(topic)).findFirst().orElseThrow();
	}

	@Test
	void courseMasteryIsStaffOnly() {
		assertStatus(HttpStatus.FORBIDDEN, () -> service.course(OTHER_TEACHER, "c-1"));
	}

	@Test
	void courseListsOnlyEnrolledStudentsSortedByName() {
		when(enrollments.findWhere("courseId", "c-1")).thenReturn(List.of(
				enrollment("c-1", "s-2", "ben"), enrollment("c-1", "s-1", "Ana")));
		when(attempts.findWhere("courseId", "c-1")).thenReturn(List.of(
				attempt("s-1", "c-1", "z-earth", 2, 2),
				attempt("gone", "c-1", "z-earth", 2, 2)));

		List<StudentMastery> result = service.course(OWNER, "c-1");

		assertThat(result).extracting(StudentMastery::studentName).containsExactly("Ana", "ben");
		assertThat(topic(result.get(0).topics(), "earth").level()).isEqualTo("mastered");
		assertThat(result.get(1).topics()).allSatisfy((t) -> assertThat(t.level()).isEqualTo("not_started"));
	}

	@Test
	void lessonTopicWinsAndBlankFallsBackToCourseTopic() {
		when(enrollments.findWhere("courseId", "c-1")).thenReturn(List.of(enrollment("c-1", "s-1", "Ana")));
		when(attempts.findWhere("courseId", "c-1")).thenReturn(List.of(
				attempt("s-1", "c-1", "z-earth", 1, 2),
				attempt("s-1", "c-1", "z-life", 2, 2)));

		List<TopicMastery> topics = service.course(OWNER, "c-1").get(0).topics();

		assertThat(topic(topics, "earth").percent()).isEqualTo(50);
		assertThat(topic(topics, "life").percent()).isEqualTo(100);
		assertThat(topic(topics, "physical").quizzesAvailable()).isZero();
	}

	@Test
	void mineIgnoresCoursesTheStudentLeft() {
		when(enrollments.findWhere("studentUid", "s-1")).thenReturn(List.of(enrollment("c-1", "s-1", "Ana")));
		when(attempts.findWhere("studentUid", "s-1")).thenReturn(List.of(
				attempt("s-1", "c-1", "z-earth", 1, 2),
				attempt("s-1", "c-left", "z-old", 2, 2)));

		List<TopicMastery> topics = service.mine(STUDENT);

		assertThat(topic(topics, "earth").percent()).isEqualTo(50);
		assertThat(topic(topics, "earth").quizzesTaken()).isEqualTo(1);
		assertThat(topic(topics, "life").quizzesTaken()).isZero();
		assertThat(topic(topics, "life").quizzesAvailable()).isEqualTo(1);
	}

	@Test
	void courseRowsCarryLessonsAccuracyAndTopicsNeedingHelp() {
		when(enrollments.findWhere("courseId", "c-1")).thenReturn(List.of(
				enrollment("c-1", "s-1", "Ana"), enrollment("c-1", "s-2", "Ben")));
		// Ana: two misses on the Earth quiz, full marks on the Life quiz (2 of 6 answered right).
		when(attempts.findWhere("courseId", "c-1")).thenReturn(List.of(
				attempt("s-1", "c-1", "z-earth", 0, 2),
				attempt("s-1", "c-1", "z-earth", 0, 2),
				attempt("s-1", "c-1", "z-life", 2, 2)));
		com.gglearn.backend.entity.Quiz system = quiz("system-life", null, null);
		system.setSystem(true);
		system.setTopic("life");
		when(quizzes.findById("system-life")).thenReturn(Optional.of(system));
		when(questions.findWhere("quizId", "system-life")).thenReturn(List.of(question("system-life"), question("system-life")));
		when(attempts.findWhere("quizId", "system-life")).thenReturn(List.of(attempt("s-1", null, "system-life", 2, 2)));
		when(progress.findWhere("courseId", "c-1")).thenReturn(List.of(
				done("s-1", "l-earth", true), done("s-1", "l-blank", false), done("s-1", "l-deleted", true)));

		List<StudentMastery> rows = service.course(OWNER, "c-1");

		StudentMastery ana = rows.get(0);
		assertThat(ana.lessonsCompleted()).isEqualTo(1);
		assertThat(ana.lessonsTotal()).isEqualTo(2);
		assertThat(ana.teacherAccuracy()).isEqualTo(33);
		assertThat(ana.systemAccuracy()).isEqualTo(100);
		assertThat(ana.needsHelp()).containsExactly("earth");
		assertThat(topic(ana.topics(), "life").level()).isEqualTo("mastered");

		StudentMastery ben = rows.get(1);
		assertThat(ben.lessonsCompleted()).isZero();
		assertThat(ben.teacherAccuracy()).isNull();
		assertThat(ben.systemAccuracy()).isNull();
		assertThat(ben.needsHelp()).isEmpty();
	}

	private static com.gglearn.backend.entity.LessonProgress done(String uid, String lessonId, boolean completed) {
		com.gglearn.backend.entity.LessonProgress p = new com.gglearn.backend.entity.LessonProgress();
		p.setStudentUid(uid);
		p.setLessonId(lessonId);
		p.setCourseId("c-1");
		p.setCompletedAt(completed ? com.google.cloud.Timestamp.now() : null);
		return p;
	}

	@Test
	void mineForATeacherIsAllNotStarted() {
		List<TopicMastery> topics = service.mine(OWNER);

		assertThat(topics).extracting(TopicMastery::topic).containsExactly("life", "earth", "physical");
		assertThat(topics).allSatisfy((t) -> assertThat(t.level()).isEqualTo("not_started"));
	}
}
