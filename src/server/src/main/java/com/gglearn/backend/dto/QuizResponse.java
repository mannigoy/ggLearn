package com.gglearn.backend.dto;

import com.gglearn.backend.entity.Quiz;

import java.time.Instant;

/** `totalPoints` is the number of questions in the quiz. `system` marks GG Learn quizzes, which carry their `topic`. */
public record QuizResponse(
		String id,
		String courseId,
		String lessonId,
		String title,
		Long passingScore,
		int totalPoints,
		boolean system,
		String topic,
		Instant createdAt,
		Instant updatedAt) {

	public static QuizResponse from(Quiz quiz, int totalPoints) {
		return new QuizResponse(
				quiz.getId(),
				quiz.getCourseId(),
				quiz.getLessonId(),
				quiz.getTitle(),
				quiz.getPassingScore(),
				totalPoints,
				quiz.isSystemQuiz(),
				quiz.getTopic(),
				UserResponse.toInstant(quiz.getCreatedAt()),
				UserResponse.toInstant(quiz.getUpdatedAt()));
	}
}
