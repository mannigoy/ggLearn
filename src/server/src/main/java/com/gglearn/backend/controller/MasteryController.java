package com.gglearn.backend.controller;

import com.gglearn.backend.config.FirebaseAuthFilter;
import com.gglearn.backend.dto.AuthUser;
import com.gglearn.backend.dto.StudentMastery;
import com.gglearn.backend.service.MasteryService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestAttribute;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
public class MasteryController {

	private final MasteryService masteryService;

	public MasteryController(MasteryService masteryService) {
		this.masteryService = masteryService;
	}

	/** Staff only: each enrolled student's mastery from this course's quizzes. */
	@GetMapping("/api/courses/{courseId}/mastery")
	public List<StudentMastery> course(@RequestAttribute(FirebaseAuthFilter.ATTRIBUTE) AuthUser me,
			@PathVariable String courseId) {
		return masteryService.course(me, courseId);
	}
}
