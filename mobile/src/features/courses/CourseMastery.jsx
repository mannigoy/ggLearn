import { StyleSheet, Text, View } from 'react-native';
import Card from '../../components/Card';
import { ErrorState, Loading } from '../../components/States';
import { TOPICS } from '../../lib/constants.js';
import { LEVEL_LABELS, levelColor } from '../../lib/mastery.js';
import { useAsync } from '../../lib/useAsync.js';
import { courseMastery } from '../../services/masteryApi.js';
import { fonts } from '../../theme/fonts';
import { tokens } from '../../theme/tokens';
import { useRefreshOn } from './useRefreshOn.js';

const pct = (n) => (n == null ? '–' : `${n}%`);

function LevelTag({ topic, level }) {
  return (
    <View style={[styles.tag, { borderColor: levelColor(level) }]}>
      <Text style={styles.tagText}>{`${TOPICS[topic] || topic}: ${LEVEL_LABELS[level] || level}`}</Text>
    </View>
  );
}

/** Staff view: each enrolled student's level per topic, from this course's quizzes only. */
export default function CourseMastery({ courseId, refreshKey }) {
  const { data, error, loading, reload } = useAsync(() => courseMastery(courseId), [courseId]);
  useRefreshOn(refreshKey, reload);

  let body;
  if (loading) body = <Loading />;
  else if (!data) body = <ErrorState message={error} onRetry={reload} />;
  else if (data.length === 0) body = <Text style={styles.empty}>No students yet.</Text>;
  else {
    body = data.map((s) => (
      <View key={s.studentUid} style={styles.student}>
        <Text style={styles.name}>{s.studentName}</Text>
        {s.lessonsTotal != null ? <Text style={styles.meta}>{`${s.lessonsCompleted} of ${s.lessonsTotal} lessons`}</Text> : null}
        {'teacherAccuracy' in s ? (
          <Text style={styles.meta}>{`Quizzes ${pct(s.teacherAccuracy)} · GG Learn ${pct(s.systemAccuracy)}`}</Text>
        ) : null}
        {s.needsHelp?.length ? (
          <Text style={styles.help}>{`Needs help: ${s.needsHelp.map((t) => TOPICS[t] || t).join(', ')}`}</Text>
        ) : null}
        <View style={styles.tags}>
          {s.topics.map((t) => <LevelTag key={t.topic} topic={t.topic} level={t.level} />)}
        </View>
      </View>
    ));
  }
  return (
    <Card>
      <Text accessibilityRole="header" style={styles.title}>Students</Text>
      {data && error ? <ErrorState message={error} onRetry={reload} /> : null}
      {body}
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.heading, fontSize: tokens.type.h2, color: tokens.colors.text },
  empty: { fontFamily: fonts.body, fontSize: tokens.type.body, color: tokens.colors.muted, marginTop: tokens.space(2) },
  student: { marginTop: tokens.space(4), gap: tokens.space(2) },
  name: { fontFamily: fonts.bodyBold, fontSize: tokens.type.body, color: tokens.colors.text },
  meta: { fontFamily: fonts.body, fontSize: tokens.type.small, color: tokens.colors.text },
  help: { fontFamily: fonts.bodyBold, fontSize: tokens.type.small, color: tokens.colors.coralDark },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.space(2) },
  tag: {
    borderWidth: 2,
    borderRadius: tokens.radii.pill,
    paddingHorizontal: tokens.space(3),
    paddingVertical: tokens.space(1),
    backgroundColor: tokens.colors.white,
  },
  tagText: { fontFamily: fonts.bodyBold, fontSize: tokens.type.small, color: tokens.colors.text },
});
