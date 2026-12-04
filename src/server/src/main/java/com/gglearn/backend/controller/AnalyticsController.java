package com.gglearn.backend.controller;

import com.gglearn.backend.config.FirebaseAuthFilter;
import com.gglearn.backend.dto.AnalyticsResponse;
import com.gglearn.backend.dto.AuthUser;
import com.gglearn.backend.service.AnalyticsService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class AnalyticsController {

	private final AnalyticsService analyticsService;

	public AnalyticsController(AnalyticsService analyticsService) {
		this.analyticsService = analyticsService;
	}

	/** Admins only. */
	@GetMapping("/api/admin/analytics")
	public AnalyticsResponse analytics(@RequestAttribute(FirebaseAuthFilter.ATTRIBUTE) AuthUser me) {
		return analyticsService.analytics(me);
	}
}
