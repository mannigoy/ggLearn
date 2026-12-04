package com.gglearn.backend.dto;

import java.util.List;

/**
 * A leaderboard for one grade (`scope` "grade") or one topic (`scope` "topic").
 * Names are first name plus last initial. Accuracies are whole-number percents, or null with no attempts.
 */
public record LeaderboardResponse(String scope, String value, List<Row> rows) {

	public record Row(
			int rank,
			String studentUid,
			String name,
			int lessonsCompleted,
			Integer accuracy,
			Integer teacherAccuracy,
			Integer systemAccuracy,
			boolean me) {
	}
}
