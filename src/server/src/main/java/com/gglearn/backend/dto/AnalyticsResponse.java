package com.gglearn.backend.dto;

import java.util.List;

/**
 * Platform-wide science stats for admins. Accuracy is correct ÷ answered across every attempt,
 * as a whole-number percent, or null with no attempts. Topics are ordered most enrolled first.
 */
public record AnalyticsResponse(
		int students,
		int lessonsCompleted,
		int attempts,
		Integer accuracy,
		List<TopicStats> topics,
		List<CourseStats> topCourses) {

	public record TopicStats(String topic, int courses, int enrollments, int lessonsCompleted, int attempts, Integer accuracy) {
	}

	public record CourseStats(String courseId, String title, String topic, int enrollments) {
	}
}
