package com.gglearn.backend.service;

import com.gglearn.backend.entity.Attempt;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class AccuracyTest {

	private static Attempt attempt(Long score, Long total) {
		Attempt a = new Attempt();
		a.setScore(score);
		a.setTotal(total);
		return a;
	}

	@Test
	void isNullWithNoAttempts() {
		assertThat(Accuracy.percent(List.of())).isNull();
	}

	@Test
	void countsEveryAttemptNotJustTheBest() {
		// 1 of 4, then 4 of 4: 5 right out of 8 answered.
		assertThat(Accuracy.percent(List.of(attempt(1L, 4L), attempt(4L, 4L)))).isEqualTo(63);
	}

	@Test
	void skipsAttemptsWithMissingNumbers() {
		assertThat(Accuracy.percent(List.of(attempt(null, 4L), attempt(2L, null), attempt(1L, 2L)))).isEqualTo(50);
	}
}
