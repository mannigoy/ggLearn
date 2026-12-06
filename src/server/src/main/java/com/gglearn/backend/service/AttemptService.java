package com.gglearn.backend.service;

import com.gglearn.backend.dto.AttemptRequest;
import com.gglearn.backend.dto.AttemptResponse;
import com.gglearn.backend.dto.AuthUser;
import com.gglearn.backend.entity.Attempt;
import com.gglearn.backend.entity.Question;
import com.gglearn.backend.entity.Quiz;
import com.gglearn.backend.entity.Role;
import com.gglearn.backend.entity.User;
import com.gglearn.backend.exception.ApiException;
import com.gglearn.backend.repository.AttemptRepository;
import com.gglearn.backend.repository.QuestionRepository;
import com.gglearn.backend.repository.QuizRepository;
import com.google.cloud.Timestamp;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/** Students submit quiz answers; the server marks them. Correct answers never leave the server. */
@Service
public class AttemptService {

	static final String CHANGED_MESSAGE = "This quiz has changed. Reload it and try again.";

	private static final Comparator<Attempt> NEWEST_FIRST = Comparator.comparing(Attempt::getCreatedAt,
			Comparator.nullsFirst(Comparator.<Timestamp>naturalOrder())).reversed();

	private final AttemptRepository attempts;
	private final QuizRepository quizzes;
	private final QuestionRepository questions;
	private final CourseAccess access;
	private final UserService userService;

	public AttemptService(AttemptRepository attempts, QuizRepository quizzes, QuestionRepository questions,
			CourseAccess access, UserService userService) {
		this.attempts = attempts;
		this.quizzes = quizzes;
		this.questions = questions;
		this.access = access;
		this.userService = userService;
	}

	public AttemptResponse submit(AuthUser me, String quizId, AttemptRequest body) {
		User caller = userService.getProfile(me);
		if (!caller.hasRole(Role.STUDENT)) throw ApiException.forbidden("Only students can take quizzes.");
		Quiz quiz = requireQuiz(quizId);
		// Any student may take a GG Learn quiz; course quizzes need enrolment.
		if (!quiz.isSystemQuiz()) access.requireMember(caller, quiz.getCourseId());

		List<Question> current = questions.findWhere("quizId", quizId);
		if (current.isEmpty()) throw ApiException.badRequest("This quiz has no questions yet.");
		Map<String, String> given = body.answers() == null ? Map.of() : body.answers();
		Set<String> ids = current.stream().map(Question::getId).collect(Collectors.toSet());
		if (!ids.equals(given.keySet())) throw ApiException.badRequest(CHANGED_MESSAGE);

		Map<String, String> answers = new HashMap<>();
		Map<String, Boolean> results = new HashMap<>();
		long score = 0;
		for (Question question : current) {
			String answer = given.get(question.getId()) == null ? "" : given.get(question.getId()).trim();
			List<String> choices = question.getChoices() == null ? List.of() : question.getChoices();
			if (!choices.contains(answer)) throw ApiException.badRequest("Pick one of the choices.");
			boolean right = answer.equals(question.getCorrectAnswer());
			answers.put(question.getId(), answer);
			results.put(question.getId(), right);
			if (right) score++;
		}
		long total = current.size();
		// Capped at the question count: a score set before questions were added (or after some
		// were deleted) must never make a perfect attempt fail.
		long passingScore = quiz.getPassingScore() == null ? total : Math.min(quiz.getPassingScore(), total);

		Map<String, Object> fields = new HashMap<>();
		fields.put("studentUid", caller.getUid());
		fields.put("quizId", quizId);
		fields.put("lessonId", quiz.getLessonId());
		fields.put("courseId", quiz.getCourseId());
		if (quiz.isSystemQuiz()) fields.put("topic", quiz.getTopic());
		fields.put("answers", answers);
		fields.put("results", results);
		fields.put("score", score);
		fields.put("total", total);
		fields.put("passingScore", passingScore);
		fields.put("passed", score >= passingScore);
		String id = attempts.create(fields);

		Attempt saved = attempts.findById(id).orElseThrow(() -> ApiException.notFound("That attempt doesn’t exist."));
		return AttemptResponse.from(saved, best(mineFor(caller.getUid(), quizId)));
	}

	/** The caller's attempts at one quiz, newest first. */
	public List<AttemptResponse> mine(AuthUser me, String quizId) {
		User caller = userService.getProfile(me);
		Quiz quiz = requireQuiz(quizId);
		// Any student may take a GG Learn quiz; course quizzes need enrolment.
		if (!quiz.isSystemQuiz()) access.requireMember(caller, quiz.getCourseId());
		return mineFor(caller.getUid(), quizId).stream().map((a) -> AttemptResponse.from(a, null)).toList();
	}

	private List<Attempt> mineFor(String uid, String quizId) {
		return attempts.findWhere("studentUid", uid).stream()
				.filter((a) -> quizId.equals(a.getQuizId()))
				.sorted(NEWEST_FIRST)
				.toList();
	}

	/** Highest score/total; on a tie the newer attempt wins (the list is newest first). */
	private static AttemptResponse.Best best(List<Attempt> newestFirst) {
		Attempt top = null;
		for (Attempt attempt : newestFirst) {
			if (attempt.getTotal() == null || attempt.getTotal() <= 0 || attempt.getScore() == null) continue;
			if (top == null || attempt.getScore() * top.getTotal() > top.getScore() * attempt.getTotal()) top = attempt;
		}
		return top == null ? null : new AttemptResponse.Best(top.getScore(), top.getTotal());
	}

	private Quiz requireQuiz(String id) {
		return quizzes.findById(id).orElseThrow(() -> ApiException.notFound("That quiz doesn’t exist."));
	}
}
