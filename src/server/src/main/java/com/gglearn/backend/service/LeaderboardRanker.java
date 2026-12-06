package com.gglearn.backend.service;

import com.gglearn.backend.dto.LeaderboardResponse.Row;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;

/**
 * Orders students by lessons completed, then quiz accuracy (no attempts counts as last), then name.
 * Students level on both lessons and accuracy share a rank (1, 2, 3, 3, 5).
 */
final class LeaderboardRanker {

	/** One student's totals: right and answered counts for teacher-made and GG Learn quizzes. */
	record Entry(String uid, String name, int lessons, long teacherRight, long teacherAnswered, long systemRight,
			long systemAnswered) {

		Integer accuracy() {
			return percent(teacherRight + systemRight, teacherAnswered + systemAnswered);
		}
	}

	private LeaderboardRanker() {
	}

	static List<Row> rank(List<Entry> entries, String meUid, int limit) {
		Comparator<Entry> order = Comparator.comparingInt(Entry::lessons).reversed()
				.thenComparing(Entry::accuracy, Comparator.nullsLast(Comparator.<Integer>reverseOrder()))
				.thenComparing((Entry e) -> e.name() == null ? "" : e.name().trim(), String.CASE_INSENSITIVE_ORDER);
		List<Entry> sorted = entries.stream().sorted(order).toList();

		List<Row> rows = new ArrayList<>();
		int rank = 0;
		Entry previous = null;
		for (int i = 0; i < sorted.size(); i++) {
			Entry e = sorted.get(i);
			boolean tie = previous != null && previous.lessons() == e.lessons() && Objects.equals(previous.accuracy(), e.accuracy());
			if (!tie) rank = i + 1;
			previous = e;
			boolean me = e.uid().equals(meUid);
			if (i < limit || me) rows.add(toRow(rank, e, me));
		}
		return rows;
	}

	/** "Ana Maria Cruz" becomes "Ana C.": children on a shared board show no full names. */
	static String displayName(String full) {
		if (full == null || full.isBlank()) return "Student";
		String[] parts = full.trim().split("\\s+");
		if (parts.length == 1) return parts[0];
		return parts[0] + " " + Character.toUpperCase(parts[parts.length - 1].charAt(0)) + ".";
	}

	private static Row toRow(int rank, Entry e, boolean me) {
		return new Row(rank, e.uid(), displayName(e.name()), e.lessons(), e.accuracy(),
				percent(e.teacherRight(), e.teacherAnswered()), percent(e.systemRight(), e.systemAnswered()), me);
	}

	private static Integer percent(long right, long answered) {
		return answered <= 0 ? null : (int) Math.round(100.0 * right / answered);
	}
}
