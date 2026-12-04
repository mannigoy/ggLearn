package com.gglearn.backend.service;

import com.gglearn.backend.dto.TopicMastery;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Turns quiz attempts into per-topic mastery. Pure: callers fetch the data.
 * For each quiz a student has taken, the best score counts; a topic's percent is
 * the rounded average of those best scores. Quizzes with no questions don't count.
 */
public final class MasteryCalculator {

	/** Life, Earth, Physical: the order every response uses. */
	public static final List<String> TOPICS = List.of("life", "earth", "physical");

	public record QuizInfo(String quizId, String topic, int questionCount) {
	}

	public record Score(String quizId, long score, long total) {
	}

	private MasteryCalculator() {
	}

	public static String levelFor(Integer percent) {
		if (percent == null) return "not_started";
		if (percent >= 80) return "mastered";
		if (percent >= 50) return "getting_there";
		return "learning";
	}

	public static List<TopicMastery> compute(List<QuizInfo> quizzes, List<Score> attempts) {
		Map<String, String> topicOf = new HashMap<>();
		Map<String, Integer> available = new HashMap<>();
		for (QuizInfo quiz : quizzes) {
			if (quiz.questionCount() <= 0) continue;
			topicOf.put(quiz.quizId(), quiz.topic());
			available.merge(quiz.topic(), 1, Integer::sum);
		}

		Map<String, Double> best = new HashMap<>();
		for (Score attempt : attempts) {
			if (attempt.total() <= 0 || !topicOf.containsKey(attempt.quizId())) continue;
			best.merge(attempt.quizId(), (double) attempt.score() / attempt.total(), Math::max);
		}

		Map<String, List<Double>> byTopic = new HashMap<>();
		best.forEach((quizId, ratio) -> byTopic.computeIfAbsent(topicOf.get(quizId), (k) -> new ArrayList<>()).add(ratio));

		List<TopicMastery> result = new ArrayList<>();
		for (String topic : TOPICS) {
			List<Double> ratios = byTopic.getOrDefault(topic, List.of());
			Integer percent = ratios.isEmpty() ? null
					: (int) Math.round(ratios.stream().mapToDouble(Double::doubleValue).average().orElse(0) * 100);
			result.add(new TopicMastery(topic, percent, levelFor(percent), ratios.size(), available.getOrDefault(topic, 0)));
		}
		return result;
	}
}
