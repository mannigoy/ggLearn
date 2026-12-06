package com.gglearn.backend.service;

import com.gglearn.backend.dto.TopicMastery;
import com.gglearn.backend.service.MasteryCalculator.QuizInfo;
import com.gglearn.backend.service.MasteryCalculator.Score;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class MasteryCalculatorTest {

	private static TopicMastery topic(List<TopicMastery> all, String topic) {
		return all.stream().filter((t) -> t.topic().equals(topic)).findFirst().orElseThrow();
	}

	@Test
	void noQuizzesGivesThreeNotStartedTopicsInOrder() {
		List<TopicMastery> result = MasteryCalculator.compute(List.of(), List.of());

		assertThat(result).extracting(TopicMastery::topic).containsExactly("life", "earth", "physical");
		assertThat(result).allSatisfy((t) -> {
			assertThat(t.level()).isEqualTo("not_started");
			assertThat(t.percent()).isNull();
			assertThat(t.quizzesTaken()).isZero();
			assertThat(t.quizzesAvailable()).isZero();
		});
	}

	@Test
	void bestAttemptCountsNotLatest() {
		List<TopicMastery> result = MasteryCalculator.compute(
				List.of(new QuizInfo("q1", "life", 4)),
				List.of(new Score("q1", 3, 4), new Score("q1", 1, 4)));

		TopicMastery life = topic(result, "life");
		assertThat(life.percent()).isEqualTo(75);
		assertThat(life.level()).isEqualTo("getting_there");
		assertThat(life.quizzesTaken()).isEqualTo(1);
		assertThat(life.quizzesAvailable()).isEqualTo(1);
	}

	@Test
	void averagesTakenQuizzesOnlyAndCountsUntakenAsAvailable() {
		List<TopicMastery> result = MasteryCalculator.compute(
				List.of(new QuizInfo("a", "earth", 5), new QuizInfo("b", "earth", 5), new QuizInfo("c", "earth", 2)),
				List.of(new Score("a", 5, 5), new Score("b", 3, 5)));

		TopicMastery earth = topic(result, "earth");
		assertThat(earth.percent()).isEqualTo(80);
		assertThat(earth.level()).isEqualTo("mastered");
		assertThat(earth.quizzesTaken()).isEqualTo(2);
		assertThat(earth.quizzesAvailable()).isEqualTo(3);
	}

	@Test
	void levelBoundaries() {
		assertThat(MasteryCalculator.levelFor(null)).isEqualTo("not_started");
		assertThat(MasteryCalculator.levelFor(0)).isEqualTo("learning");
		assertThat(MasteryCalculator.levelFor(49)).isEqualTo("learning");
		assertThat(MasteryCalculator.levelFor(50)).isEqualTo("getting_there");
		assertThat(MasteryCalculator.levelFor(79)).isEqualTo("getting_there");
		assertThat(MasteryCalculator.levelFor(80)).isEqualTo("mastered");
	}

	@Test
	void percentIsRoundedAverage() {
		List<TopicMastery> result = MasteryCalculator.compute(
				List.of(new QuizInfo("a", "physical", 3), new QuizInfo("b", "physical", 1)),
				List.of(new Score("a", 2, 3), new Score("b", 1, 1)));

		assertThat(topic(result, "physical").percent()).isEqualTo(83);
	}

	@Test
	void quizWithNoQuestionsDropsOutEvenWithAttempts() {
		List<TopicMastery> result = MasteryCalculator.compute(
				List.of(new QuizInfo("empty", "life", 0)),
				List.of(new Score("empty", 2, 2)));

		TopicMastery life = topic(result, "life");
		assertThat(life.level()).isEqualTo("not_started");
		assertThat(life.quizzesTaken()).isZero();
		assertThat(life.quizzesAvailable()).isZero();
	}

	@Test
	void attemptForUnknownQuizIsIgnored() {
		List<TopicMastery> result = MasteryCalculator.compute(
				List.of(new QuizInfo("q1", "life", 2)),
				List.of(new Score("gone", 2, 2)));

		TopicMastery life = topic(result, "life");
		assertThat(life.level()).isEqualTo("not_started");
		assertThat(life.quizzesAvailable()).isEqualTo(1);
	}
}
