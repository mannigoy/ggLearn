package com.gglearn.backend.service;

import com.gglearn.backend.dto.AnalyticsResponse;
import com.gglearn.backend.dto.AnalyticsResponse.CourseStats;
import com.gglearn.backend.dto.AnalyticsResponse.TopicStats;
import com.gglearn.backend.dto.AuthUser;
import com.gglearn.backend.entity.Attempt;
import com.gglearn.backend.entity.Course;
import com.gglearn.backend.entity.Enrollment;
import com.gglearn.backend.entity.Lesson;
import com.gglearn.backend.entity.LessonProgress;
import com.gglearn.backend.entity.Quiz;
import com.gglearn.backend.repository.AttemptRepository;
import com.gglearn.backend.repository.CourseRepository;
import com.gglearn.backend.repository.EnrollmentRepository;
import com.gglearn.backend.repository.LessonRepository;
import com.gglearn.backend.repository.ProgressRepository;
import com.gglearn.backend.repository.QuizRepository;
import com.gglearn.backend.repository.UserRepository;
import com.google.cloud.Timestamp;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.util.List;
import java.util.Optional;

import static com.gglearn.backend.service.Fixtures.assertStatus;
import static com.gglearn.backend.service.Fixtures.user;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class AnalyticsServiceTest {

	private final UserRepository users = mock(UserRepository.class);
	private final ProgressRepository progress = mock(ProgressRepository.class);
	private final AttemptRepository attempts = mock(AttemptRepository.class);
	private final LessonRepository lessons = mock(LessonRepository.class);
	private final CourseRepository courses = mock(CourseRepository.class);
	private final EnrollmentRepository enrollments = mock(EnrollmentRepository.class);
	private final QuizRepository quizzes = mock(QuizRepository.class);
	private final AnalyticsService service = new AnalyticsService(users, progress, attempts, lessons, courses, enrollments,
			quizzes, new UserService(users));

	private static final AuthUser ADMIN = new AuthUser("a-1", "a@example.com");
	private static final AuthUser TEACHER = new AuthUser("t-1", "t@example.com");

	private static Course course(String id, String title, String topic) {
		Course c = new Course();
		c.setId(id);
		c.setTitle(title);
		c.setTopic(topic);
		return c;
	}

	private static Enrollment enrolled(String courseId, String uid) {
		Enrollment e = new Enrollment();
		e.setCourseId(courseId);
		e.setStudentUid(uid);
		return e;
	}

	private static Lesson lesson(String id, String courseId, String topic) {
		Lesson l = new Lesson();
		l.setId(id);
		l.setCourseId(courseId);
		l.setTopic(topic);
		return l;
	}

	private static LessonProgress done(String uid, String lessonId, boolean completed) {
		LessonProgress p = new LessonProgress();
		p.setStudentUid(uid);
		p.setLessonId(lessonId);
		p.setCompletedAt(completed ? Timestamp.now() : null);
		return p;
	}

	private static Attempt attempt(String quizId, String courseId, String topic, long score, long total) {
		Attempt a = new Attempt();
		a.setStudentUid("s-1");
		a.setQuizId(quizId);
		a.setCourseId(courseId);
		a.setTopic(topic);
		a.setScore(score);
		a.setTotal(total);
		return a;
	}

	@BeforeEach
	void setUp() {
		when(users.findById("a-1")).thenReturn(Optional.of(user("a-1", "admin")));
		when(users.findById("t-1")).thenReturn(Optional.of(user("t-1", "teacher")));
		when(users.findByRole("student")).thenReturn(List.of(user("s-1", "student"), user("s-2", "student"), user("s-3", "student")));
		when(courses.findAll()).thenReturn(List.of(
				course("c-plants", "Plants", "life"), course("c-rocks", "Rocks", "earth"),
				course("c-weather", "Weather", "earth"), course("c-magnets", "Magnets", "physical")));
		when(enrollments.findAll()).thenReturn(List.of(
				enrolled("c-rocks", "s-1"), enrolled("c-rocks", "s-2"), enrolled("c-weather", "s-3"),
				enrolled("c-plants", "s-1")));
		when(lessons.findAll()).thenReturn(List.of(lesson("l-seeds", "c-plants", "life"), lesson("l-soil", "c-rocks", "")));
		when(progress.findAll()).thenReturn(List.of(
				done("s-1", "l-seeds", true), done("s-2", "l-seeds", true), done("s-1", "l-soil", true),
				done("s-3", "l-seeds", false), done("s-1", "l-deleted", true)));
		Quiz z = new Quiz();
		z.setId("z-seeds");
		z.setLessonId("l-seeds");
		when(quizzes.findAll()).thenReturn(List.of(z));
		when(attempts.findAll()).thenReturn(List.of(
				attempt("z-seeds", "c-plants", null, 1, 2), attempt("system-earth", null, "earth", 3, 4)));
	}

	@Test
	void adminsOnly() {
		assertStatus(HttpStatus.FORBIDDEN, () -> service.analytics(TEACHER));
	}

	@Test
	void totalsAcrossThePlatform() {
		AnalyticsResponse stats = service.analytics(ADMIN);

		assertThat(stats.students()).isEqualTo(3);
		assertThat(stats.lessonsCompleted()).isEqualTo(3);
		assertThat(stats.attempts()).isEqualTo(2);
		assertThat(stats.accuracy()).isEqualTo(67);
	}

	@Test
	void topicsAreOrderedByEnrollments() {
		List<TopicStats> topics = service.analytics(ADMIN).topics();

		assertThat(topics).extracting(TopicStats::topic).containsExactly("earth", "life", "physical");
		TopicStats earth = topics.get(0);
		assertThat(earth.courses()).isEqualTo(2);
		assertThat(earth.enrollments()).isEqualTo(3);
		// l-soil has no topic of its own, so it takes its course's: earth.
		assertThat(earth.lessonsCompleted()).isEqualTo(1);
		assertThat(earth.attempts()).isEqualTo(1);
		assertThat(earth.accuracy()).isEqualTo(75);
		TopicStats life = topics.get(1);
		assertThat(life.lessonsCompleted()).isEqualTo(2);
		assertThat(life.accuracy()).isEqualTo(50);
		assertThat(topics.get(2).accuracy()).isNull();
	}

	@Test
	void topCoursesByEnrollments() {
		List<CourseStats> top = service.analytics(ADMIN).topCourses();

		assertThat(top).extracting(CourseStats::title).containsExactly("Rocks", "Plants", "Weather", "Magnets");
		assertThat(top.get(0).enrollments()).isEqualTo(2);
		assertThat(top.get(3).enrollments()).isZero();
	}
}
