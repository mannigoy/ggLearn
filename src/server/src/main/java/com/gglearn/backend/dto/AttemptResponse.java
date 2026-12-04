package com.gglearn.backend.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.gglearn.backend.entity.Attempt;

import java.time.Instant;
import java.util.Map;

/**
 * A marked attempt. It never carries the student's answers or the correct answers,
 * only whether each question was right. `best` is only set on a fresh submission.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record AttemptResponse(
		String id,
		String quizId,
		long score,
		long total,
		boolean passed,
		long passingScore,
		Map<String, Boolean> results,
		Instant createdAt,
		Best best) {

	public record Best(long score, long total) {
	}

	public static AttemptResponse from(Attempt attempt, Best best) {
		long total = attempt.getTotal() == null ? 0 : attempt.getTotal();
		return new AttemptResponse(
				attempt.getId(),
				attempt.getQuizId(),
				attempt.getScore() == null ? 0 : attempt.getScore(),
				total,
				Boolean.TRUE.equals(attempt.getPassed()),
				attempt.getPassingScore() == null ? total : attempt.getPassingScore(),
				attempt.getResults() == null ? Map.of() : attempt.getResults(),
				UserResponse.toInstant(attempt.getCreatedAt()),
				best);
	}
}
