package com.gglearn.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.List;

/** The full set of ticked step indexes for one experiment (it replaces what was stored). */
public record TicksRequest(
		@NotBlank(message = "Pick an experiment.")
		String experimentId,
		@NotNull(message = "Send the ticked steps.")
		List<@NotNull Integer> steps) {
}
