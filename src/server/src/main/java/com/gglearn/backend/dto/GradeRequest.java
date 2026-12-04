package com.gglearn.backend.dto;

import jakarta.validation.constraints.NotBlank;

/** A student's own grade: K or 1 to 6. */
public record GradeRequest(
		@NotBlank(message = "Pick a grade.")
		String gradeLevel) {
}
