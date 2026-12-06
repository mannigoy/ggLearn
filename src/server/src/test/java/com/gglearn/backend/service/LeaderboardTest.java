package com.gglearn.backend.service;

import com.gglearn.backend.dto.AuthUser;
import com.gglearn.backend.dto.LeaderboardResponse;
import com.gglearn.backend.dto.LeaderboardResponse.Row;
import com.gglearn.backend.entity.Attempt;
import com.gglearn.backend.entity.Course;
import com.gglearn.backend.entity.Lesson;
import com.gglearn.backend.entity.LessonProgress;
import com.gglearn.backend.entity.Quiz;
import com.gglearn.backend.entity.User;
import com.gglearn.backend.exception.ApiException;
import com.gglearn.backend.repository.AttemptRepository;
import com.gglearn.backend.repository.CourseRepository;
import com.gglearn.backend.repository.LessonRepository;
import com.gglearn.backend.repository.ProgressRepository;
import com.gglearn.backend.repository.QuizRepository;
import com.gglearn.backend.repository.UserRepository;
import com.gglearn.backend.service.LeaderboardRanker.Entry;
import com.google.cloud.Timestamp;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static com.gglearn.backend.service.Fixtures.course;
import static com.gglearn.backend.service.Fixtures.user;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class LeaderboardTest {

	// Ranking (pure)

	private static Entry entry(String uid, String name, int lessons, long tRight, long tAnswered, long sRight, long sAnswered) {
		return new Entry(uid, name, lessons, tRight, tAnswered, sRight, sAnswered);
	}

	@Test
	void ranksByLessonsThenAccuracyThenName() {
		List<Row> rows = LeaderboardRanker.rank(List.of(
				entry("a", "Zed Young", 2, 1, 2, 0, 0),
				entry("b", "Amy Bell", 3, 0, 4, 0, 0),
				entry("c", "Cal Dean", 2, 2, 2, 0, 0),
				entry("d", "bo Ray", 2, 1, 2, 0, 0),
				entry("e", "Eve Fox", 2, 0, 0, 0, 0)), "zzz", 50);

		assertThat(rows).extracting(Row::studentUid).containsExactly("b", "c", "d", "a", "e");
		assertThat(rows).extracting(Row::rank).containsExactly(1, 2, 3, 3, 5);
	}

	@Test
	void accuracyCombinesBothKindsAndKeepsThemSeparateToo() {
		Row row = LeaderboardRanker.rank(List.of(entry("a", "Ana Cruz", 1, 3, 4, 1, 4)), "a", 50).get(0);

		assertThat(row.accuracy()).isEqualTo(50);
		assertThat(row.teacherAccuracy()).isEqualTo(75);
		assertThat(row.systemAccuracy()).isEqualTo(25);
		assertThat(row.me()).isTrue();
	}

	@Test
	void showsFirstNameAndLastInitialOnly() {
		assertThat(LeaderboardRanker.displayName("Ana Maria Cruz")).isEqualTo("Ana C.");
		assertThat(LeaderboardRanker.displayName("  ana  ")).isEqualTo("ana");
		assertThat(LeaderboardRanker.displayName(null)).isEqualTo("Student");
	}

	@Test
	void keepsTheTopRowsAndAddsTheCallerBelowThem() {
		List<Entry> many = new ArrayList<>();
		for (int i = 0; i < 60; i++) many.add(entry("u" + i, "Kid " + i, 60 - i, 0, 0, 0, 0));

		List<Row> rows = LeaderboardRanker.rank(many, "u55", 50);

		assertThat(rows).hasSize(51);
		assertThat(rows.get(50).studentUid()).isEqualTo("u55");
		assertThat(rows.get(50).rank()).isEqualTo(56);
		assertThat(rows.get(50).me()).isTrue();
	}

	// Service

	private final UserRepository users = mock(UserRepository.class);
	private final ProgressRepository progress = mock(ProgressRepository.class);
	private final AttemptRepository attempts = mock(AttemptRepository.class);
	private final LessonRepository lessons = mock(LessonRepository.class);
	private final CourseRepository courses = mock(CourseRepository.class);
	private final QuizRepository quizzes = mock(QuizRepository.class);
	private final LeaderboardService service = new LeaderboardService(users, progress, attempts, lessons, courses, quizzes,
			new UserService(users));

	private static final AuthUser ANA = new AuthUser("s-1", "a@example.com");

	private static User student(String uid, String name, String grade) {
		User u = user(uid, "student");
		u.setName(name);
		u.setGradeLevel(grade);
		return u;
	}

	private static Lesson lesson(String id, String courseId, String topic) {
		Lesson l = new Lesson();
		l.setId(id);
		l.setCourseId(courseId);
		l.setTopic(topic);
		return l;
	}

	private static LessonProgress done(String uid, String lessonId) {
		LessonProgress p = new LessonProgress();
		p.setStudentUid(uid);
		p.setLessonId(lessonId);
		p.setCompletedAt(Timestamp.now());
		return p;
	}

	private static Quiz quiz(String id, String lessonId, boolean system, String topic) {
		Quiz q = new Quiz();
		q.setId(id);
		q.setLessonId(lessonId);
		q.setSystem(system);
		q.setTopic(topic);
		return q;
	}

	private static Attempt attempt(String uid, String quizId, String courseId, long score, long total) {
		Attempt a = new Attempt();
		a.setStudentUid(uid);
		a.setQuizId(quizId);
		a.setCourseId(courseId);
		a.setScore(score);
		a.setTotal(total);
		return a;
	}

	@BeforeEach
	void setUp() {
		User ana = student("s-1", "Ana Cruz", "3");
		User ben = student("s-2", "Ben Ong", "3");
		User cy = student("s-3", "Cy Lim", "4");
		User off = student("s-4", "Off Kid", "3");
		off.setDisabled(true);
		when(users.findById("s-1")).thenReturn(Optional.of(ana));
		when(users.findByRole("student")).thenReturn(List.of(ana, ben, cy, off));
		Course life = course("c-1", "t-1");
		when(courses.findAll()).thenReturn(List.of(life));
		when(lessons.findAll()).thenReturn(List.of(lesson("l-life", "c-1", "life"), lesson("l-earth", "c-1", "earth"),
				lesson("l-blank", "c-1", "")));
		when(progress.findAll()).thenReturn(List.of(done("s-1", "l-life"), done("s-1", "l-earth"), done("s-2", "l-blank"),
				done("s-2", "l-gone"), done("s-3", "l-life")));
		when(quizzes.findAll()).thenReturn(List.of(quiz("z-earth", "l-earth", false, null), quiz("system-life", null, true, "life")));
		when(attempts.findAll()).thenReturn(List.of(attempt("s-1", "z-earth", "c-1", 1, 2), attempt("s-2", "system-life", null, 2, 2)));
	}

	@Test
	void gradeBoardListsActiveStudentsInThatGradeCountingAllTheirWork() {
		LeaderboardResponse board = service.board(ANA, "3", null);

		assertThat(board.scope()).isEqualTo("grade");
		assertThat(board.value()).isEqualTo("3");
		assertThat(board.rows()).extracting(Row::name).containsExactly("Ana C.", "Ben O.");
		assertThat(board.rows().get(0).lessonsCompleted()).isEqualTo(2);
		// A lesson that was deleted doesn't count.
		assertThat(board.rows().get(1).lessonsCompleted()).isEqualTo(1);
		assertThat(board.rows().get(0).me()).isTrue();
	}

	@Test
	void topicBoardCountsOnlyThatTopic() {
		LeaderboardResponse board = service.board(ANA, null, "life");

		// Life lessons: l-life, and l-blank (no lesson topic, so the course's: life). Quizzes: the Life system quiz.
		assertThat(board.rows()).extracting(Row::studentUid).containsExactly("s-2", "s-1", "s-3");
		Row ben = board.rows().get(0);
		assertThat(ben.lessonsCompleted()).isEqualTo(1);
		assertThat(ben.systemAccuracy()).isEqualTo(100);
		Row ana = board.rows().get(1);
		assertThat(ana.lessonsCompleted()).isEqualTo(1);
		assertThat(ana.accuracy()).isNull();
	}

	@Test
	void needsExactlyOneOfGradeOrTopic() {
		for (String[] query : new String[][] { { null, null }, { "3", "life" }, { "9", null }, { null, "space" } }) {
			assertThatThrownBy(() -> service.board(ANA, query[0], query[1]))
					.isInstanceOfSatisfying(ApiException.class, (e) -> assertThat(e.getStatus()).isEqualTo(HttpStatus.BAD_REQUEST));
		}
	}
}
