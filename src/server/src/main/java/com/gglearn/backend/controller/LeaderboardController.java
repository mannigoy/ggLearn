package com.gglearn.backend.controller;

import com.gglearn.backend.config.FirebaseAuthFilter;
import com.gglearn.backend.dto.AuthUser;
import com.gglearn.backend.dto.LeaderboardResponse;
import com.gglearn.backend.service.LeaderboardService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class LeaderboardController {

	private final LeaderboardService leaderboardService;

	public LeaderboardController(LeaderboardService leaderboardService) {
		this.leaderboardService = leaderboardService;
	}

	/** `?grade=3` or `?topic=life`, exactly one. Any signed-in user. */
	@GetMapping("/api/leaderboard")
	public LeaderboardResponse board(@RequestAttribute(FirebaseAuthFilter.ATTRIBUTE) AuthUser me,
			@RequestParam(required = false) String grade, @RequestParam(required = false) String topic) {
		return leaderboardService.board(me, grade, topic);
	}
}
