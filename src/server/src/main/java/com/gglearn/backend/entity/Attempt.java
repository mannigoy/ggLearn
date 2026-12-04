package com.gglearn.backend.entity;

import com.google.cloud.Timestamp;
import com.google.cloud.firestore.annotation.DocumentId;

import java.util.Map;

/** Firestore attempts/{id}: one student's marked submission of one quiz. */
public class Attempt {

	@DocumentId
	private String id;
	private String studentUid;
	private String quizId;
	private String lessonId;
	private String courseId;
	/** Set on attempts at system quizzes, which have no course. */
	private String topic;
	private Map<String, String> answers;
	private Map<String, Boolean> results;
	private Long score;
	private Long total;
	private Long passingScore;
	private Boolean passed;
	private Timestamp createdAt;
	private Timestamp updatedAt;

	public Attempt() {
		// Firestore needs a no-arg constructor.
	}

	public String getId() { return id; }
	public void setId(String id) { this.id = id; }
	public String getStudentUid() { return studentUid; }
	public void setStudentUid(String studentUid) { this.studentUid = studentUid; }
	public String getQuizId() { return quizId; }
	public void setQuizId(String quizId) { this.quizId = quizId; }
	public String getLessonId() { return lessonId; }
	public void setLessonId(String lessonId) { this.lessonId = lessonId; }
	public String getCourseId() { return courseId; }
	public void setCourseId(String courseId) { this.courseId = courseId; }
	public String getTopic() { return topic; }
	public void setTopic(String topic) { this.topic = topic; }
	public Map<String, String> getAnswers() { return answers; }
	public void setAnswers(Map<String, String> answers) { this.answers = answers; }
	public Map<String, Boolean> getResults() { return results; }
	public void setResults(Map<String, Boolean> results) { this.results = results; }
	public Long getScore() { return score; }
	public void setScore(Long score) { this.score = score; }
	public Long getTotal() { return total; }
	public void setTotal(Long total) { this.total = total; }
	public Long getPassingScore() { return passingScore; }
	public void setPassingScore(Long passingScore) { this.passingScore = passingScore; }
	public Boolean getPassed() { return passed; }
	public void setPassed(Boolean passed) { this.passed = passed; }
	public Timestamp getCreatedAt() { return createdAt; }
	public void setCreatedAt(Timestamp createdAt) { this.createdAt = createdAt; }
	public Timestamp getUpdatedAt() { return updatedAt; }
	public void setUpdatedAt(Timestamp updatedAt) { this.updatedAt = updatedAt; }
}
