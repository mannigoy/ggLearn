package com.gglearn.backend.entity;

import com.google.cloud.Timestamp;
import com.google.cloud.firestore.annotation.DocumentId;

import java.util.List;
import java.util.Map;

/** Firestore progress/{lessonId}_{studentUid}: one student's ticks and completion for one lesson. */
public class LessonProgress {

	@DocumentId
	private String id;
	private String studentUid;
	private String lessonId;
	private String courseId;
	/** experimentId to the indexes of ticked steps. Firestore stores whole numbers as Long. */
	private Map<String, List<Long>> ticks;
	private Timestamp completedAt;
	private Timestamp createdAt;
	private Timestamp updatedAt;

	public LessonProgress() {
		// Firestore needs a no-arg constructor.
	}

	public String getId() { return id; }
	public void setId(String id) { this.id = id; }
	public String getStudentUid() { return studentUid; }
	public void setStudentUid(String studentUid) { this.studentUid = studentUid; }
	public String getLessonId() { return lessonId; }
	public void setLessonId(String lessonId) { this.lessonId = lessonId; }
	public String getCourseId() { return courseId; }
	public void setCourseId(String courseId) { this.courseId = courseId; }
	public Map<String, List<Long>> getTicks() { return ticks; }
	public void setTicks(Map<String, List<Long>> ticks) { this.ticks = ticks; }
	public Timestamp getCompletedAt() { return completedAt; }
	public void setCompletedAt(Timestamp completedAt) { this.completedAt = completedAt; }
	public Timestamp getCreatedAt() { return createdAt; }
	public void setCreatedAt(Timestamp createdAt) { this.createdAt = createdAt; }
	public Timestamp getUpdatedAt() { return updatedAt; }
	public void setUpdatedAt(Timestamp updatedAt) { this.updatedAt = updatedAt; }
}
