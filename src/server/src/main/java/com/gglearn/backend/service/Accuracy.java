package com.gglearn.backend.service;

import com.gglearn.backend.entity.Attempt;

import java.util.Collection;

/**
 * Quiz accuracy: correct answers ÷ questions answered, across every attempt (not just the best),
 * so retaking a quiz until it passes doesn't inflate it.
 */
final class Accuracy {

	private Accuracy() {
	}

	/** A whole-number percent, or null when nothing has been answered. */
	static Integer percent(Collection<Attempt> attempts) {
		long right = 0;
		long answered = 0;
		for (Attempt a : attempts) {
			if (a.getScore() == null || a.getTotal() == null || a.getTotal() <= 0) continue;
			right += a.getScore();
			answered += a.getTotal();
		}
		return answered == 0 ? null : (int) Math.round(100.0 * right / answered);
	}
}
