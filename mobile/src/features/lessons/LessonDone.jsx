import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Icon from '../../components/Icon';
import { completeLesson } from '../../services/progressApi.js';
import { fonts } from '../../theme/fonts';
import { tokens } from '../../theme/tokens';

const day = (iso) => (iso ? new Date(iso).toLocaleDateString() : '');

/**
 * Mark as done for a student. Experiments are optional; every quiz in the lesson must be passed
 * first, so the button waits while `progress.quizzesLeft` isn't empty. Once done, a lesson stays done.
 */
export default function LessonDone({ lessonId, progress }) {
  const [state, setState] = useState(progress);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (state?.completedAt) {
    return (
      <Card>
        <View style={styles.row}>
          <Icon name="check" color={tokens.colors.mint} size={36} />
          <Text accessibilityRole="header" style={styles.done}>{`Lesson done on ${day(state.completedAt)}`}</Text>
        </View>
      </Card>
    );
  }

  const quizLeft = (state?.quizzesLeft || []).length > 0;
  const mark = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      setState(await completeLesson(lessonId));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      {quizLeft ? <Text style={styles.note}>Pass the quiz first.</Text> : null}
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      <Button label="Mark as done" variant="mint" busy={busy} disabled={quizLeft} onPress={mark} />
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: tokens.space(2) },
  done: { flex: 1, fontFamily: fonts.heading, fontSize: tokens.type.h2, color: tokens.colors.text },
  note: { fontFamily: fonts.body, fontSize: tokens.type.body, color: tokens.colors.muted, marginBottom: tokens.space(2) },
  error: { fontFamily: fonts.bodyBold, fontSize: tokens.type.body, color: tokens.colors.coralDark, marginBottom: tokens.space(2) },
});
