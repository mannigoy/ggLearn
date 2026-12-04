package com.gglearn.backend.controller;

import com.gglearn.backend.config.FirebaseAuthFilter;
import com.gglearn.backend.dto.AuthUser;
import com.gglearn.backend.dto.ProgressResponse;
import com.gglearn.backend.dto.TicksRequest;
import com.gglearn.backend.service.ProgressService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

/** A student's own progress in a lesson: experiment ticks and Mark as done. */
@RestController
public class ProgressController {

	private final ProgressService progressService;

	public ProgressController(ProgressService progressService) {
		this.progressService = progressService;
	}

	@GetMapping("/api/lessons/{lessonId}/progress/me")
	public ProgressResponse mine(@RequestAttribute(FirebaseAuthFilter.ATTRIBUTE) AuthUser me, @PathVariable String lessonId) {
		return progressService.mine(me, lessonId);
	}

	@PutMapping("/api/lessons/{lessonId}/progress/me/ticks")
	public ProgressResponse ticks(@RequestAttribute(FirebaseAuthFilter.ATTRIBUTE) AuthUser me, @PathVariable String lessonId,
			@Valid @RequestBody TicksRequest body) {
		return progressService.saveTicks(me, lessonId, body);
	}

	@PostMapping("/api/lessons/{lessonId}/complete")
	public ProgressResponse complete(@RequestAttribute(FirebaseAuthFilter.ATTRIBUTE) AuthUser me, @PathVariable String lessonId) {
		return progressService.complete(me, lessonId);
	}
}
