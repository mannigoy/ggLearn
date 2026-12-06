package com.gglearn.backend.service;

import com.gglearn.backend.dto.AnalyticsResponse;
import com.gglearn.backend.dto.AnalyticsResponse.CourseStats;
import com.gglearn.backend.dto.AnalyticsResponse.TopicStats;
import com.gglearn.backend.dto.AuthUser;
import com.gglearn.backend.entity.Attempt;
import com.gglearn.backend.entity.Course;
import com.gglearn.backend.entity.Enrollment;
import com.gglearn.backend.entity.LessonProgress;
import com.gglearn.backend.entity.Role;
import com.gglearn.backend.repository.AttemptRepository;
import com.gglearn.backend.repository.CourseRepository;
import com.gglearn.backend.repository.EnrollmentRepository;
import com.gglearn.backend.repository.LessonRepository;
import com.gglearn.backend.repository.ProgressRepository;
import com.gglearn.backend.repository.QuizRepository;
import com.gglearn.backend.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

/** Science stats across the whole platform, for admins. */
@Service
public class AnalyticsService {

	static final int TOP_COURSES = 5;

	private final UserRepository users;
	private final ProgressRepository progress;
	private final AttemptRepository attempts;
	private final LessonRepository lessons;
	private final CourseRepository courses;
	private final EnrollmentRepository enrollments;
	private final QuizRepository quizzes;
	private final UserService userService;

	public AnalyticsService(UserRepository users, ProgressRepository progress, AttemptRepository attempts,
			LessonRepository lessons, CourseRepository courses, EnrollmentRepository enrollments, QuizRepository quizzes,
			UserService userService) {
		this.users = users;
		this.progress = progress;
		this.attempts = attempts;
		this.lessons = lessons;
		this.courses = courses;
		this.enrollments = enrollments;
		this.quizzes = quizzes;
		this.userService = userService;
	}

	public AnalyticsResponse analytics(AuthUser me) {
		userService.requireRole(me, Role.ADMIN);

		List<Course> allCourses = courses.findAll();
		TopicIndex topics = new TopicIndex(allCourses, lessons.findAll(), quizzes.findAll());
		List<Enrollment> allEnrollments = enrollments.findAll();
		List<LessonProgress> completed = progress.findAll().stream()
				.filter((p) -> p.getCompletedAt() != null && topics.lessonExists(p.getLessonId()))
				.toList();
		List<Attempt> allAttempts = attempts.findAll();

		List<TopicStats> byTopic = new ArrayList<>();
		for (String topic : MasteryCalculator.TOPICS) {
			List<Attempt> inTopic = allAttempts.stream().filter((a) -> topic.equals(topics.attempt(a))).toList();
			byTopic.add(new TopicStats(topic,
					(int) allCourses.stream().filter((c) -> topic.equals(c.getTopic())).count(),
					(int) allEnrollments.stream().filter((e) -> topic.equals(topics.course(e.getCourseId()))).count(),
					(int) completed.stream().filter((p) -> topic.equals(topics.lesson(p.getLessonId()))).count(),
					inTopic.size(),
					Accuracy.percent(inTopic)));
		}
		// Most popular first; the fixed topic order breaks ties (sort is stable).
		byTopic.sort(Comparator.comparingInt(TopicStats::enrollments).reversed()
				.thenComparing(Comparator.comparingInt(TopicStats::lessonsCompleted).reversed()));

		Map<String, Long> perCourse = allEnrollments.stream()
				.map(Enrollment::getCourseId).filter(Objects::nonNull)
				.collect(Collectors.groupingBy((id) -> id, Collectors.counting()));
		List<CourseStats> top = allCourses.stream()
				.map((c) -> new CourseStats(c.getId(), c.getTitle(), c.getTopic(), perCourse.getOrDefault(c.getId(), 0L).intValue()))
				.sorted(Comparator.comparingInt(CourseStats::enrollments).reversed()
						.thenComparing((CourseStats c) -> c.title() == null ? "" : c.title(), String.CASE_INSENSITIVE_ORDER))
				.limit(TOP_COURSES)
				.toList();

		return new AnalyticsResponse(users.findByRole(Role.STUDENT.value()).size(), completed.size(), allAttempts.size(),
				Accuracy.percent(allAttempts), byTopic, top);
	}
}
