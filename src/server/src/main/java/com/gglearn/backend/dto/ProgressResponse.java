package com.gglearn.backend.dto;

import java.time.Instant;
import java.util.List;
import java.util.Map;

/**
 * A student's progress in one lesson. `quizzesLeft` lists the lesson's quizzes (with questions)
 * the student hasn't passed yet; Mark as done works once it is empty.
 */
public record ProgressResponse(
		String lessonId,
		Map<String, List<Integer>> ticks,
		Instant completedAt,
		List<String> quizzesLeft) {
}
