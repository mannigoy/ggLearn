package com.gglearn.backend.service;

import com.gglearn.backend.repository.QuestionRepository;
import com.gglearn.backend.repository.QuizRepository;
import com.gglearn.backend.service.SystemQuizzes.Item;
import com.gglearn.backend.service.SystemQuizzes.SystemQuiz;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.Map;

/**
 * Creates the GG Learn quizzes and their questions on start-up when they're missing.
 * Fixed ids make it safe to run on every start; existing documents are never touched.
 */
@Component
public class SystemQuizSeeder implements ApplicationRunner {

	private static final Logger log = LoggerFactory.getLogger(SystemQuizSeeder.class);

	private final QuizRepository quizzes;
	private final QuestionRepository questions;

	public SystemQuizSeeder(QuizRepository quizzes, QuestionRepository questions) {
		this.quizzes = quizzes;
		this.questions = questions;
	}

	@Override
	public void run(ApplicationArguments args) {
		try {
			seed();
		} catch (RuntimeException e) {
			// The API still works without them; the next start tries again.
			log.warn("Could not seed the GG Learn quizzes: {}", e.getMessage());
		}
	}

	void seed() {
		for (SystemQuiz quiz : SystemQuizzes.all()) {
			if (quizzes.findById(quiz.id()).isEmpty()) {
				Map<String, Object> fields = new HashMap<>();
				fields.put("title", quiz.title());
				fields.put("system", true);
				fields.put("topic", quiz.topic());
				fields.put("passingScore", quiz.passingScore());
				fields.put("courseId", null);
				fields.put("lessonId", null);
				quizzes.createWithId(quiz.id(), fields);
			}
			for (int i = 0; i < quiz.questions().size(); i++) {
				String id = SystemQuizzes.questionId(quiz.id(), i + 1);
				if (questions.findById(id).isPresent()) continue;
				Item item = quiz.questions().get(i);
				Map<String, Object> fields = new HashMap<>();
				fields.put("quizId", quiz.id());
				fields.put("courseId", null);
				fields.put("questionText", item.text());
				fields.put("choices", item.choices());
				fields.put("correctAnswer", item.answer());
				fields.put("order", (long) i + 1);
				questions.createWithId(id, fields);
			}
		}
	}
}
