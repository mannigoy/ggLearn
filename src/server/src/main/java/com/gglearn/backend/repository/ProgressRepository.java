package com.gglearn.backend.repository;

import com.gglearn.backend.entity.LessonProgress;
import com.google.cloud.firestore.Firestore;
import org.springframework.stereotype.Repository;

/** progress/{lessonId}_{studentUid}. Fixed ids keep one record per student per lesson. */
@Repository
public class ProgressRepository extends FirestoreCollection<LessonProgress> {

	public ProgressRepository(Firestore firestore) {
		super(firestore, "progress", LessonProgress.class);
	}

	public static String idFor(String lessonId, String studentUid) {
		return lessonId + "_" + studentUid;
	}
}
