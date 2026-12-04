package com.gglearn.backend.dto;

/**
 * One student's standing in one science topic.
 * `percent` is null when `level` is `not_started`. `level` is one of
 * `not_started`, `learning`, `getting_there` or `mastered`.
 */
public record TopicMastery(String topic, Integer percent, String level, int quizzesTaken, int quizzesAvailable) {
}
