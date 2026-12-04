import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Button from '../../components/Button';
import Card from '../../components/Card';
import Confirm from '../../components/Confirm';
import Icon from '../../components/Icon';
import { createQuestion, deleteQuestion, updateQuestion } from '../../services/questionApi.js';
import { fonts } from '../../theme/fonts';
import { tokens } from '../../theme/tokens';
import QuestionForm from './QuestionForm';

function Choice({ label, correct }) {
  return (
    <View
      style={styles.choice}
      accessible={correct}
      accessibilityLabel={correct ? `Correct answer: ${label}` : undefined}
    >
      {correct ? <Icon name="check" color={tokens.colors.mint} size={28} /> : <View style={styles.spacer} />}
      <Text style={[styles.choiceText, correct && styles.correct]}>{label}</Text>
    </View>
  );
}

/**
 * The course teacher's (or an admin's) view of a quiz: every question with its correct answer
 * marked, plus add, edit and delete. Calls onChanged after a change so the screen reloads
 * the quiz and its question count.
 */
export default function StaffQuiz({ quiz, questions, onChanged }) {
  // null: no form; 'new': adding; otherwise the question being edited.
  const [editing, setEditing] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState('');

  const save = async (body) => {
    if (editing === 'new') await createQuestion(quiz.id, body);
    else await updateQuestion(editing.id, body);
    setEditing(null);
    onChanged?.();
  };

  const remove = async (question) => {
    if (busyId) return;
    setMessage('');
    setBusyId(question.id);
    try {
      await deleteQuestion(question.id);
      onChanged?.();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const header = (
    <Card>
      <Text accessibilityRole="header" style={styles.title}>{quiz.title}</Text>
      <Text style={styles.note}>{`Pass with ${quiz.passingScore} of ${quiz.totalPoints}`}</Text>
    </Card>
  );

  if (editing) {
    return (
      <>
        {header}
        <QuestionForm initial={editing === 'new' ? null : editing} onSave={save} onCancel={() => setEditing(null)} />
      </>
    );
  }

  return (
    <>
      {header}
      {questions.length === 0 ? (
        <Card><Text style={styles.note}>No questions yet. Add the first one.</Text></Card>
      ) : null}
      {questions.map((q, i) => (
        <Card key={q.id}>
          <Text style={styles.question}>{`${i + 1}. ${q.questionText}`}</Text>
          {(q.choices || []).map((c) => (
            <Choice key={c} label={c} correct={c === q.correctAnswer} />
          ))}
          <View style={styles.actions}>
            <Button small variant="plain" label="Edit" accessibilityLabel={`Edit question ${i + 1}`} onPress={() => setEditing(q)} />
            <Confirm
              label="Delete"
              accessibilityLabel={`Delete question ${i + 1}`}
              message="Delete this question?"
              busy={busyId === q.id}
              onYes={() => remove(q)}
            />
          </View>
        </Card>
      ))}
      {message ? <Text accessibilityRole="alert" style={styles.error}>{message}</Text> : null}
      <Button label="Add question" variant="sun" onPress={() => setEditing('new')} />
    </>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.heading, fontSize: tokens.type.h1, color: tokens.colors.text },
  note: { fontFamily: fonts.body, fontSize: tokens.type.body, color: tokens.colors.muted, marginTop: tokens.space(2) },
  question: { fontFamily: fonts.bodyBold, fontSize: tokens.type.body, color: tokens.colors.text, marginBottom: tokens.space(2) },
  choice: { flexDirection: 'row', alignItems: 'center', gap: tokens.space(2), paddingVertical: tokens.space(1) },
  spacer: { width: 28 },
  choiceText: { flex: 1, fontFamily: fonts.body, fontSize: tokens.type.body, color: tokens.colors.text },
  correct: { fontFamily: fonts.bodyBold },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.space(2), marginTop: tokens.space(2), alignItems: 'center' },
  error: { fontFamily: fonts.bodyBold, fontSize: tokens.type.body, color: tokens.colors.coralDark },
});
