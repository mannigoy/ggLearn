package com.gglearn.backend.service;

import com.gglearn.backend.dto.AuthUser;
import com.gglearn.backend.dto.StudentMastery;
import com.gglearn.backend.dto.TopicMastery;
import com.gglearn.backend.entity.Attempt;
import com.gglearn.backend.entity.Course;
import com.gglearn.backend.entity.Enrollment;
import com.gglearn.backend.entity.Lesson;
import com.gglearn.backend.entity.Question;
import com.gglearn.backend.entity.Quiz;
import com.gglearn.backend.entity.Role;
import com.gglearn.backend.entity.User;
import com.gglearn.backend.exception.ApiException;
import com.gglearn.backend.repository.AttemptRepository;
import com.gglearn.backend.repository.EnrollmentRepository;
import com.gglearn.backend.repository.LessonRepository;
import com.gglearn.backend.repository.QuestionRepository;
import com.gglearn.backend.repository.QuizRepository;
import com.gglearn.backend.service.MasteryCalculator.QuizInfo;
import com.gglearn.backend.service.MasteryCalculator.Score;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * Per-topic mastery, worked out from stored attempts each time it's asked for.
 * A student sees theirs across the courses they're enrolled in now; course staff see
 * each enrolled student's, counting only that course's quizzes.
 */
@Service
public class MasteryService {

	private final AttemptRepository attempts;
	private final EnrollmentRepository enrollments;
	private final QuizRepository quizzes;
	private final QuestionRepository questions;
	private final LessonRepository lessons;
	private final CourseAccess access;
	private final UserService userService;

	public MasteryService(AttemptRepository attempts, EnrollmentRepository enrollments, QuizRepository quizzes,
			QuestionRepository questions, LessonRepository lessons, CourseAccess access, UserService userService) {
		this.attempts = attempts;
		this.enrollments = enrollments;
		this.quizzes = quizzes;
		this.questions = questions;
		this.lessons = lessons;
		this.access = access;
		this.userService = userService;
	}

	public List<TopicMastery> mine(AuthUser me) {
		User caller = userService.getProfile(me);
		if (!caller.hasRole(Role.STUDENT)) return MasteryCalculator.compute(List.of(), List.of());

		Set<String> courseIds = new HashSet<>();
		List<QuizInfo> infos = new ArrayList<>();
		for (Enrollment enrollment : enrollments.findWhere("studentUid", caller.getUid())) {
			if (!courseIds.add(enrollment.getCourseId())) continue;
			Course course;
			try {
				course = access.requireCourse(enrollment.getCourseId());
			} catch (ApiException gone) {
				continue;
			}
			infos.addAll(quizInfos(course));
		}
		// GG Learn quizzes count for every student, enrolled anywhere or not.
		Set<String> systemIds = new HashSet<>();
		for (Quiz quiz : quizzes.findWhere("system", true)) {
			systemIds.add(quiz.getId());
			infos.add(new QuizInfo(quiz.getId(), quiz.getTopic(), questions.findWhere("quizId", quiz.getId()).size()));
		}
		List<Score> scores = attempts.findWhere("studentUid", caller.getUid()).stream()
				.filter((a) -> courseIds.contains(a.getCourseId()) || systemIds.contains(a.getQuizId()))
				.map(MasteryService::score)
				.toList();
		return MasteryCalculator.compute(infos, scores);
	}

	public List<StudentMastery> course(AuthUser me, String courseId) {
		User caller = userService.getProfile(me);
		Course course = access.requireStaff(caller, courseId);
		List<QuizInfo> infos = new ArrayList<>(quizInfos(course));
		List<Attempt> courseAttempts = new ArrayList<>(attempts.findWhere("courseId", courseId));
		// The GG Learn quiz for the course's topic is shown on the course, so it counts here too.
		quizzes.findById(SystemQuizzes.idFor(course.getTopic())).filter(Quiz::isSystemQuiz).ifPresent((quiz) -> {
			infos.add(new QuizInfo(quiz.getId(), quiz.getTopic(), questions.findWhere("quizId", quiz.getId()).size()));
			courseAttempts.addAll(attempts.findWhere("quizId", quiz.getId()));
		});
		Map<String, List<Score>> byStudent = courseAttempts.stream()
				.collect(Collectors.groupingBy(Attempt::getStudentUid,
						Collectors.mapping(MasteryService::score, Collectors.toList())));

		return enrollments.findWhere("courseId", courseId).stream()
				.map((e) -> new StudentMastery(e.getStudentUid(), e.getStudentName(),
						MasteryCalculator.compute(infos, byStudent.getOrDefault(e.getStudentUid(), List.of()))))
				.sorted(Comparator.comparing((StudentMastery s) -> s.studentName() == null ? "" : s.studentName(),
						String.CASE_INSENSITIVE_ORDER))
				.toList();
	}

	/** Each quiz's topic is its lesson's, or the course's when the lesson has none. */
	private List<QuizInfo> quizInfos(Course course) {
		Map<String, Lesson> lessonById = lessons.findWhere("courseId", course.getId()).stream()
				.collect(Collectors.toMap(Lesson::getId, Function.identity(), (a, b) -> a));
		Map<String, Long> counts = questions.findWhere("courseId", course.getId()).stream()
				.filter((q) -> q.getQuizId() != null)
				.collect(Collectors.groupingBy(Question::getQuizId, Collectors.counting()));

		List<QuizInfo> infos = new ArrayList<>();
		for (Quiz quiz : quizzes.findWhere("courseId", course.getId())) {
			Lesson lesson = lessonById.get(quiz.getLessonId());
			String topic = lesson != null && lesson.getTopic() != null && !lesson.getTopic().isBlank()
					? lesson.getTopic() : course.getTopic();
			infos.add(new QuizInfo(quiz.getId(), topic, counts.getOrDefault(quiz.getId(), 0L).intValue()));
		}
		return infos;
	}

	private static Score score(Attempt attempt) {
		return new Score(attempt.getQuizId(),
				attempt.getScore() == null ? 0 : attempt.getScore(),
				attempt.getTotal() == null ? 0 : attempt.getTotal());
	}
}
