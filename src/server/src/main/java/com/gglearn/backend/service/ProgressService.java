package com.gglearn.backend.service;

import com.gglearn.backend.dto.AuthUser;
import com.gglearn.backend.dto.ProgressResponse;
import com.gglearn.backend.dto.TicksRequest;
import com.gglearn.backend.entity.Attempt;
import com.gglearn.backend.entity.Experiment;
import com.gglearn.backend.entity.LessonProgress;
import com.gglearn.backend.entity.Lesson;
import com.gglearn.backend.entity.Question;
import com.gglearn.backend.entity.Quiz;
import com.gglearn.backend.entity.Role;
import com.gglearn.backend.entity.User;
import com.gglearn.backend.exception.ApiException;
import com.gglearn.backend.repository.AttemptRepository;
import com.gglearn.backend.repository.ExperimentRepository;
import com.gglearn.backend.repository.LessonRepository;
import com.gglearn.backend.repository.ProgressRepository;
import com.gglearn.backend.repository.QuestionRepository;
import com.gglearn.backend.repository.QuizRepository;
import com.google.cloud.Timestamp;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;

/**
 * Lesson progress for students: experiment ticks and Mark as done. Experiments are optional;
 * every quiz in the lesson that has questions must be passed before the lesson can be done.
 * Once done, a lesson stays done.
 */
@Service
public class ProgressService {

	private final ProgressRepository progress;
	private final LessonRepository lessons;
	private final ExperimentRepository experiments;
	private final QuizRepository quizzes;
	private final QuestionRepository questions;
	private final AttemptRepository attempts;
	private final CourseAccess access;
	private final UserService userService;

	public ProgressService(ProgressRepository progress, LessonRepository lessons, ExperimentRepository experiments,
			QuizRepository quizzes, QuestionRepository questions, AttemptRepository attempts, CourseAccess access,
			UserService userService) {
		this.progress = progress;
		this.lessons = lessons;
		this.experiments = experiments;
		this.quizzes = quizzes;
		this.questions = questions;
		this.attempts = attempts;
		this.access = access;
		this.userService = userService;
	}

	public ProgressResponse mine(AuthUser me, String lessonId) {
		User caller = requireStudent(me);
		Lesson lesson = requireLesson(lessonId);
		access.requireMember(caller, lesson.getCourseId());
		return respond(lesson, caller.getUid(), find(lessonId, caller.getUid()));
	}

	public ProgressResponse saveTicks(AuthUser me, String lessonId, TicksRequest body) {
		User caller = requireStudent(me);
		Lesson lesson = requireLesson(lessonId);
		access.requireMember(caller, lesson.getCourseId());

		Experiment experiment = experiments.findById(body.experimentId())
				.filter((e) -> lessonId.equals(e.getLessonId()))
				.orElseThrow(() -> ApiException.badRequest("That experiment isn’t in this lesson."));
		int stepCount = experiment.getSteps() == null ? 0 : experiment.getSteps().size();
		Set<Long> steps = new TreeSet<>();
		for (Integer step : body.steps()) {
			if (step == null || step < 0 || step >= stepCount) throw ApiException.badRequest("That step isn’t in this experiment.");
			steps.add(step.longValue());
		}

		// One merge write that creates the record if needed and touches only this experiment's ticks,
		// so quick taps and saves for other experiments can't clash or undo each other.
		Map<String, Object> fields = owner(lesson, caller.getUid());
		fields.put("ticks", Map.of(experiment.getId(), List.copyOf(steps)));
		progress.merge(ProgressRepository.idFor(lessonId, caller.getUid()), fields);
		return respond(lesson, caller.getUid(), find(lessonId, caller.getUid()));
	}

	public ProgressResponse complete(AuthUser me, String lessonId) {
		User caller = requireStudent(me);
		Lesson lesson = requireLesson(lessonId);
		access.requireMember(caller, lesson.getCourseId());

		LessonProgress existing = find(lessonId, caller.getUid());
		if (existing != null && existing.getCompletedAt() != null) return respond(lesson, caller.getUid(), existing);
		if (!quizzesLeft(lesson, caller.getUid()).isEmpty()) {
			throw ApiException.badRequest("Pass every quiz in this lesson first.");
		}
		Map<String, Object> fields = owner(lesson, caller.getUid());
		fields.put("completedAt", Timestamp.now());
		progress.merge(ProgressRepository.idFor(lessonId, caller.getUid()), fields);
		return respond(lesson, caller.getUid(), find(lessonId, caller.getUid()));
	}

	/** The lesson's quizzes that have questions and no passed attempt by this student. */
	List<String> quizzesLeft(Lesson lesson, String uid) {
		Set<String> withQuestions = questions.findWhere("courseId", lesson.getCourseId()).stream()
				.map(Question::getQuizId).filter(Objects::nonNull).collect(Collectors.toSet());
		Set<String> passed = attempts.findWhere("studentUid", uid).stream()
				.filter((a) -> Boolean.TRUE.equals(a.getPassed()))
				.map(Attempt::getQuizId).collect(Collectors.toSet());
		return quizzes.findWhere("lessonId", lesson.getId()).stream()
				.map(Quiz::getId)
				.filter((id) -> withQuestions.contains(id) && !passed.contains(id))
				.sorted()
				.toList();
	}

	private ProgressResponse respond(Lesson lesson, String uid, LessonProgress record) {
		Map<String, List<Integer>> ticks = new HashMap<>();
		if (record != null && record.getTicks() != null) {
			record.getTicks().forEach((k, v) -> ticks.put(k, v == null ? List.of() : v.stream().map(Long::intValue).toList()));
		}
		Timestamp completedAt = record == null ? null : record.getCompletedAt();
		return new ProgressResponse(lesson.getId(), ticks, completedAt == null ? null : completedAt.toDate().toInstant(),
				completedAt != null ? List.of() : quizzesLeft(lesson, uid));
	}

	/** Who and what the record belongs to; written with every merge so a new record is complete. */
	private static Map<String, Object> owner(Lesson lesson, String uid) {
		Map<String, Object> fields = new HashMap<>();
		fields.put("studentUid", uid);
		fields.put("lessonId", lesson.getId());
		fields.put("courseId", lesson.getCourseId());
		return fields;
	}

	private LessonProgress find(String lessonId, String uid) {
		return progress.findById(ProgressRepository.idFor(lessonId, uid)).orElse(null);
	}

	private User requireStudent(AuthUser me) {
		User caller = userService.getProfile(me);
		if (!caller.hasRole(Role.STUDENT)) throw ApiException.forbidden("Only students track lesson progress.");
		return caller;
	}

	private Lesson requireLesson(String id) {
		return lessons.findById(id).orElseThrow(() -> ApiException.notFound("That lesson doesn’t exist."));
	}
}
