package com.gglearn.backend.dto;

import jakarta.validation.constraints.NotNull;

import java.util.Map;

/** A student's answers to a quiz: question id to the chosen choice text. */
public record AttemptRequest(
		@NotNull(message = "Answer every question.")
		Map<String, String> answers) {
}
