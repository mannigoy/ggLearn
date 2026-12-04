import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Confirm from '../../components/Confirm';
import { createQuiz, deleteQuiz, updateQuiz } from '../../services/quizApi.js';
import { fonts } from '../../theme/fonts';
import { tokens } from '../../theme/tokens';
import QuizForm from './QuizForm';

/** Staff tools for a lesson's quizzes: add one, or edit and delete each. Calls onChanged after any change. */
export default function StaffQuizControls({ lessonId, quizzes, onChanged }) {
  // null: no form open; 'new': adding; otherwise the quiz being edited.
  const [editing, setEditing] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState('');

  const save = async (body) => {
    if (editing === 'new') await createQuiz(lessonId, body);
    else await updateQuiz(editing.id, body);
    setEditing(null);
    onChanged?.();
  };

  const remove = async (quiz) => {
    if (busyId) return;
    setMessage('');
    setBusyId(quiz.id);
    try {
      await deleteQuiz(quiz.id);
      onChanged?.();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusyId(null);
    }
  };

  if (editing) {
    return (
      <QuizForm
        initial={editing === 'new' ? null : editing}
        totalPoints={editing === 'new' ? 0 : editing.totalPoints}
        onSave={save}
        onCancel={() => setEditing(null)}
      />
    );
  }

  return (
    <Card>
      <Text accessibilityRole="header" style={styles.title}>Quizzes</Text>
      {quizzes.map((q) => (
        <View key={q.id} style={styles.row}>
          <Text style={styles.name}>{q.title}</Text>
          <View style={styles.actions}>
            <Button small variant="plain" label="Edit" accessibilityLabel={`Edit quiz ${q.title}`} onPress={() => setEditing(q)} />
            <Confirm
              label="Delete"
              accessibilityLabel={`Delete quiz ${q.title}`}
              message="Delete this quiz? Its questions and student results are removed too."
              busy={busyId === q.id}
              onYes={() => remove(q)}
            />
          </View>
        </View>
      ))}
      {message ? <Text accessibilityRole="alert" style={styles.error}>{message}</Text> : null}
      <Button label="Add quiz" variant="sun" onPress={() => setEditing('new')} />
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.heading, fontSize: tokens.type.h2, color: tokens.colors.text },
  row: { marginVertical: tokens.space(2), gap: tokens.space(1) },
  name: { fontFamily: fonts.bodyBold, fontSize: tokens.type.body, color: tokens.colors.text },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.space(2), alignItems: 'center' },
  error: { fontFamily: fonts.bodyBold, fontSize: tokens.type.body, color: tokens.colors.coralDark, marginVertical: tokens.space(2) },
});
