package com.gglearn.backend.service;

import com.gglearn.backend.dto.AuthUser;
import com.gglearn.backend.dto.LeaderboardResponse;
import com.gglearn.backend.entity.Attempt;
import com.gglearn.backend.entity.Course;
import com.gglearn.backend.entity.Lesson;
import com.gglearn.backend.entity.LessonProgress;
import com.gglearn.backend.entity.Quiz;
import com.gglearn.backend.entity.Role;
import com.gglearn.backend.entity.User;
import com.gglearn.backend.exception.ApiException;
import com.gglearn.backend.repository.AttemptRepository;
import com.gglearn.backend.repository.CourseRepository;
import com.gglearn.backend.repository.LessonRepository;
import com.gglearn.backend.repository.ProgressRepository;
import com.gglearn.backend.repository.QuizRepository;
import com.gglearn.backend.repository.UserRepository;
import com.gglearn.backend.service.LeaderboardRanker.Entry;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Ranks active students by lessons completed, then quiz accuracy, within one grade or one topic.
 * A grade board counts all of a student's work; a topic board counts only lessons and quizzes in that topic.
 */
@Service
public class LeaderboardService {

	static final int LIMIT = 50;
	private static final String PICK = "Pick a grade or a topic.";

	private final UserRepository users;
	private final ProgressRepository progress;
	private final AttemptRepository attempts;
	private final LessonRepository lessons;
	private final CourseRepository courses;
	private final QuizRepository quizzes;
	private final UserService userService;

	public LeaderboardService(UserRepository users, ProgressRepository progress, AttemptRepository attempts,
			LessonRepository lessons, CourseRepository courses, QuizRepository quizzes, UserService userService) {
		this.users = users;
		this.progress = progress;
		this.attempts = attempts;
		this.lessons = lessons;
		this.courses = courses;
		this.quizzes = quizzes;
		this.userService = userService;
	}

	public LeaderboardResponse board(AuthUser me, String grade, String topic) {
		User caller = userService.getProfile(me);
		boolean byGrade = grade != null && !grade.isBlank();
		boolean byTopic = topic != null && !topic.isBlank();
		if (byGrade == byTopic) throw ApiException.badRequest(PICK);
		String value;
		if (byGrade) {
			try {
				value = Validation.grade(grade);
			} catch (ApiException bad) {
				throw ApiException.badRequest(PICK);
			}
		} else {
			value = topic.trim();
			if (!MasteryCalculator.TOPICS.contains(value)) throw ApiException.badRequest(PICK);
		}

		// Every lesson's topic: its own, or its course's when it has none.
		Map<String, String> courseTopic = courses.findAll().stream()
				.collect(Collectors.toMap(Course::getId, (c) -> c.getTopic() == null ? "" : c.getTopic(), (a, b) -> a));
		Map<String, String> lessonTopic = new HashMap<>();
		for (Lesson lesson : lessons.findAll()) {
			String own = lesson.getTopic();
			lessonTopic.put(lesson.getId(), own != null && !own.isBlank() ? own : courseTopic.getOrDefault(lesson.getCourseId(), ""));
		}
		Map<String, Quiz> quizById = quizzes.findAll().stream().collect(Collectors.toMap(Quiz::getId, Function.identity(), (a, b) -> a));
		String only = byTopic ? value : null;

		Map<String, Long> done = progress.findAll().stream()
				.filter((p) -> p.getCompletedAt() != null && lessonTopic.containsKey(p.getLessonId()))
				.filter((p) -> only == null || only.equals(lessonTopic.get(p.getLessonId())))
				.collect(Collectors.groupingBy(LessonProgress::getStudentUid, Collectors.counting()));
		Map<String, List<Attempt>> tries = attempts.findAll().stream()
				.filter((a) -> a.getStudentUid() != null)
				.filter((a) -> only == null || only.equals(topicOf(a, quizById, lessonTopic)))
				.collect(Collectors.groupingBy(Attempt::getStudentUid));

		List<Entry> entries = users.findByRole(Role.STUDENT.value()).stream()
				.filter((u) -> !u.isDisabled())
				.filter((u) -> !byGrade || value.equals(u.getGradeLevel()))
				.map((u) -> entry(u, done.getOrDefault(u.getUid(), 0L).intValue(), tries.getOrDefault(u.getUid(), List.of())))
				.toList();
		return new LeaderboardResponse(byGrade ? "grade" : "topic", value, LeaderboardRanker.rank(entries, caller.getUid(), LIMIT));
	}

	private static String topicOf(Attempt a, Map<String, Quiz> quizById, Map<String, String> lessonTopic) {
		if (a.getTopic() != null) return a.getTopic();
		Quiz quiz = quizById.get(a.getQuizId());
		if (quiz == null) return null;
		if (quiz.isSystemQuiz()) return quiz.getTopic();
		return lessonTopic.get(quiz.getLessonId());
	}

	private static Entry entry(User u, int lessonsDone, List<Attempt> mine) {
		long tRight = 0, tAnswered = 0, sRight = 0, sAnswered = 0;
		for (Attempt a : mine) {
			if (a.getScore() == null || a.getTotal() == null || a.getTotal() <= 0) continue;
			if (a.getCourseId() == null) {
				sRight += a.getScore();
				sAnswered += a.getTotal();
			} else {
				tRight += a.getScore();
				tAnswered += a.getTotal();
			}
		}
		return new Entry(u.getUid(), u.getName(), lessonsDone, tRight, tAnswered, sRight, sAnswered);
	}
}
