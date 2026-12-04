package com.gglearn.backend.dto;

import java.util.List;

/** One enrolled student's mastery within one course. */
public record StudentMastery(String studentUid, String studentName, List<TopicMastery> topics) {
}
