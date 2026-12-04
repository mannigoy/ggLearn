package com.gglearn.backend.controller;

import com.gglearn.backend.config.FirebaseAuthFilter;
import com.gglearn.backend.dto.AttemptRequest;
import com.gglearn.backend.dto.AttemptResponse;
import com.gglearn.backend.dto.AuthUser;
import com.gglearn.backend.service.AttemptService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class AttemptController {

	private final AttemptService attemptService;

	public AttemptController(AttemptService attemptService) {
		this.attemptService = attemptService;
	}

	@PostMapping("/api/quizzes/{quizId}/attempts")
	@ResponseStatus(HttpStatus.CREATED)
	public AttemptResponse submit(@RequestAttribute(FirebaseAuthFilter.ATTRIBUTE) AuthUser me,
			@PathVariable String quizId, @Valid @RequestBody AttemptRequest body) {
		return attemptService.submit(me, quizId, body);
	}

	@GetMapping("/api/quizzes/{quizId}/attempts/me")
	public List<AttemptResponse> mine(@RequestAttribute(FirebaseAuthFilter.ATTRIBUTE) AuthUser me,
			@PathVariable String quizId) {
		return attemptService.mine(me, quizId);
	}
}
