package com.gglearn.backend.dto;

import java.util.List;

/**
 * One enrolled student's progress within one course: the teacher dashboard row.
 * Accuracies are whole-number percents across every attempt, or null with no attempts of that kind:
 * `teacherAccuracy` for the course's own quizzes, `systemAccuracy` for the GG Learn quiz of the course topic.
 * `needsHelp` lists topics whose level is `learning`.
 */
public record StudentMastery(
		String studentUid,
		String studentName,
		List<TopicMastery> topics,
		int lessonsCompleted,
		int lessonsTotal,
		Integer teacherAccuracy,
		Integer systemAccuracy,
		List<String> needsHelp) {
}
