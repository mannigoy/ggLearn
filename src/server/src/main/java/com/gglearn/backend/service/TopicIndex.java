package com.gglearn.backend.service;

import com.gglearn.backend.entity.Attempt;
import com.gglearn.backend.entity.Course;
import com.gglearn.backend.entity.Lesson;
import com.gglearn.backend.entity.Quiz;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Which science topic each course, lesson and attempt belongs to, built from one read of each collection.
 * A lesson without a topic takes its course's; an attempt takes its GG Learn quiz's topic, or its lesson's.
 */
final class TopicIndex {

	private final Map<String, String> courseTopic = new HashMap<>();
	private final Map<String, String> lessonTopic = new HashMap<>();
	private final Map<String, Quiz> quizById = new HashMap<>();

	TopicIndex(List<Course> courses, List<Lesson> lessons, List<Quiz> quizzes) {
		for (Course c : courses) courseTopic.put(c.getId(), c.getTopic() == null ? "" : c.getTopic());
		for (Lesson l : lessons) {
			String own = l.getTopic();
			lessonTopic.put(l.getId(), own != null && !own.isBlank() ? own : courseTopic.getOrDefault(l.getCourseId(), ""));
		}
		for (Quiz q : quizzes) quizById.putIfAbsent(q.getId(), q);
	}

	String course(String courseId) {
		return courseTopic.get(courseId);
	}

	/** Null when the lesson no longer exists. */
	String lesson(String lessonId) {
		return lessonTopic.get(lessonId);
	}

	boolean lessonExists(String lessonId) {
		return lessonTopic.containsKey(lessonId);
	}

	/** Null when the quiz (or its lesson) no longer exists. */
	String attempt(Attempt a) {
		if (a.getTopic() != null) return a.getTopic();
		Quiz quiz = quizById.get(a.getQuizId());
		if (quiz == null) return null;
		if (quiz.isSystemQuiz()) return quiz.getTopic();
		return lessonTopic.get(quiz.getLessonId());
	}
}
