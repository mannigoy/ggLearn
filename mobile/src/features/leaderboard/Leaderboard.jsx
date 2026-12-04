import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Card from '../../components/Card';
import Chip from '../../components/Chip';
import GradePicker from '../../components/GradePicker';
import Screen from '../../components/Screen';
import { Empty, ErrorState, Loading } from '../../components/States';
import { useAuth } from '../../context/AuthContext.jsx';
import { ROLES, TOPICS } from '../../lib/constants.js';
import { useAsync } from '../../lib/useAsync.js';
import { useReloadOnFocus } from '../../lib/useReloadOnFocus.js';
import { getLeaderboard } from '../../services/leaderboardApi.js';
import { fonts } from '../../theme/fonts';
import { tokens } from '../../theme/tokens';

const pct = (n) => (n == null ? '–' : `${n}%`);

function RadioChips({ label, options, value, onChange }) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.chips}>
      {options.map((o) => (
        <Chip key={o.value} role="radio" label={o.label} selected={value === o.value} onPress={() => onChange(o.value)} />
      ))}
    </View>
  );
}

function Row({ row }) {
  return (
    <Card style={row.me ? styles.me : null}>
      <View style={styles.row}>
        <Text style={styles.rank}>{`#${row.rank}`}</Text>
        <View style={styles.text}>
          <Text style={styles.name}>{row.me ? `${row.name} (you)` : row.name}</Text>
          <Text style={styles.meta}>{`${row.lessonsCompleted} ${row.lessonsCompleted === 1 ? 'lesson' : 'lessons'}`}</Text>
          <Text style={styles.meta}>{`Quizzes ${pct(row.teacherAccuracy)} · GG Learn ${pct(row.systemAccuracy)}`}</Text>
        </View>
      </View>
    </Card>
  );
}

/** Students ranked by lessons done, then quiz accuracy, within a grade or a topic. */
export default function Leaderboard() {
  const { profile } = useAuth();
  const student = profile?.role === ROLES.STUDENT;
  const [mode, setMode] = useState('grade');
  const [grade, setGrade] = useState(profile?.gradeLevel || 'K');
  const [topic, setTopic] = useState('life');
  const query = mode === 'grade' ? { grade } : { topic };
  const { data, error, loading, reloading, reload } = useAsync(() => getLeaderboard(query), [mode, grade, topic]);
  useReloadOnFocus(reload);

  let body;
  if (loading) body = <Loading />;
  else if (!data) body = <ErrorState message={error} onRetry={reload} />;
  else if (data.rows.length === 0) body = <Empty title="No one here yet." />;
  else body = data.rows.map((r) => <Row key={r.studentUid} row={r} />);

  return (
    <Screen title="Leaderboard" refreshing={reloading} onRefresh={reload}>
      <RadioChips
        label="Rank by"
        value={mode}
        onChange={setMode}
        options={[{ value: 'grade', label: 'By grade' }, { value: 'topic', label: 'By topic' }]}
      />
      {mode === 'grade' ? (
        <>
          {student && !profile?.gradeLevel ? (
            <Text style={styles.note}>Pick your grade on the Me tab to join a grade leaderboard.</Text>
          ) : null}
          <GradePicker label="Grade" value={grade} onChange={setGrade} />
        </>
      ) : (
        <RadioChips
          label="Topic"
          value={topic}
          onChange={setTopic}
          options={Object.entries(TOPICS).map(([value, label]) => ({ value, label }))}
        />
      )}
      {data && error ? <ErrorState message={error} onRetry={reload} /> : null}
      {body}
    </Screen>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.space(2), marginBottom: tokens.space(3) },
  note: { fontFamily: fonts.body, fontSize: tokens.type.body, color: tokens.colors.muted, marginBottom: tokens.space(2) },
  me: { borderWidth: 3, borderColor: tokens.colors.sky },
  row: { flexDirection: 'row', alignItems: 'center', gap: tokens.space(3) },
  rank: { minWidth: 48, fontFamily: fonts.heading, fontSize: tokens.type.h2, color: tokens.colors.skyDark },
  text: { flex: 1 },
  name: { fontFamily: fonts.bodyBold, fontSize: tokens.type.body, color: tokens.colors.text },
  meta: { fontFamily: fonts.body, fontSize: tokens.type.small, color: tokens.colors.muted },
});
