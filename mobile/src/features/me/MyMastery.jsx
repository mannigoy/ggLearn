import { StyleSheet, Text, View } from 'react-native';
import Card from '../../components/Card';
import ProgressBar from '../../components/ProgressBar';
import { ErrorState, Loading } from '../../components/States';
import { TOPICS } from '../../lib/constants.js';
import { LEVEL_LABELS, levelColor } from '../../lib/mastery.js';
import { useAsync } from '../../lib/useAsync.js';
import { useReloadOnFocus } from '../../lib/useReloadOnFocus.js';
import { myMastery } from '../../services/masteryApi.js';
import { fonts } from '../../theme/fonts';
import { tokens } from '../../theme/tokens';

function TopicRow({ t }) {
  const name = TOPICS[t.topic] || t.topic;
  return (
    <View style={styles.row}>
      <View style={styles.head}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.percent}>{t.percent == null ? '–' : `${t.percent}%`}</Text>
      </View>
      <ProgressBar percent={t.percent} color={levelColor(t.level)} accessibilityLabel={`${name} mastery`} />
      <View style={styles.head}>
        <Text style={styles.level}>{LEVEL_LABELS[t.level] || t.level}</Text>
        <Text style={styles.meta}>{`${t.quizzesTaken} of ${t.quizzesAvailable} quizzes`}</Text>
      </View>
    </View>
  );
}

/** The signed-in student's mastery in each science topic. */
export default function MyMastery() {
  const { data, error, loading, reload } = useAsync(myMastery, []);
  useReloadOnFocus(reload);

  if (loading) return <Card><Loading /></Card>;
  if (!data) return <Card><ErrorState message={error} onRetry={reload} /></Card>;
  return (
    <Card>
      <Text accessibilityRole="header" style={styles.title}>My science</Text>
      {error ? <ErrorState message={error} onRetry={reload} /> : null}
      {data.map((t) => <TopicRow key={t.topic} t={t} />)}
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.heading, fontSize: tokens.type.h2, color: tokens.colors.text },
  row: { marginTop: tokens.space(4), gap: tokens.space(1) },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: tokens.space(2) },
  name: { fontFamily: fonts.bodyBold, fontSize: tokens.type.body, color: tokens.colors.text },
  percent: { fontFamily: fonts.bodyBold, fontSize: tokens.type.body, color: tokens.colors.text },
  level: { fontFamily: fonts.bodyBold, fontSize: tokens.type.small, color: tokens.colors.text },
  meta: { fontFamily: fonts.body, fontSize: tokens.type.small, color: tokens.colors.muted },
});
