package com.gglearn.backend.repository;

import com.gglearn.backend.entity.Attempt;
import com.google.cloud.firestore.Firestore;
import org.springframework.stereotype.Repository;

/** attempts/{id}. Written only by the API, never by clients. */
@Repository
public class AttemptRepository extends FirestoreCollection<Attempt> {

	public AttemptRepository(Firestore firestore) {
		super(firestore, "attempts", Attempt.class);
	}
}
