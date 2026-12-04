import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Button from '../../components/Button';
import Card from '../../components/Card';
import { bestOf } from '../../lib/mastery.js';
import { submitAttempt } from '../../services/attemptApi.js';
import { fonts } from '../../theme/fonts';
import { tokens } from '../../theme/tokens';

function Choice({ label, n, checked, disabled, onPress }) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={`${label}, question ${n}`}
      accessibilityState={{ checked }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.choice, checked && styles.choiceOn]}
    >
      <View style={[styles.dot, checked && styles.dotOn]} />
      <Text style={styles.choiceText}>{label}</Text>
    </Pressable>
  );
}

// Students answer every question, then the server marks the attempt. The result only says
// right or wrong per question: it never reveals the correct choice.
export default function TakeQuiz({ quiz, questions, attempts, onSubmitted }) {
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  // The error remembers which question list it came from, so it disappears once the
  // screen reloads the quiz.
  const [failure, setFailure] = useState(null);
  const sending = useRef(false);
  const error = failure && failure.questions === questions ? failure.message : '';
  const setError = (message) => setFailure(message ? { message, questions } : null);

  // After a reload the quiz may have changed under the student: only answers that still
  // match a current question and one of its current choices count.
  const current = Object.fromEntries(
    questions.filter((q) => (q.choices || []).includes(answers[q.id])).map((q) => [q.id, answers[q.id]]),
  );
  const best = bestOf(attempts);
  const complete = questions.length > 0 && Object.keys(current).length === questions.length;
  const passMark = Math.min(quiz.passingScore ?? questions.length, questions.length);

  const submit = async () => {
    if (sending.current || !complete) return;
    sending.current = true;
    setBusy(true);
    setError('');
    try {
      setResult(await submitAttempt(quiz.id, current));
      onSubmitted?.();
    } catch (err) {
      setError(err.message);
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  const tryAgain = () => {
    setAnswers({});
    setResult(null);
    setError('');
  };

  if (questions.length === 0) {
    return (
      <Card>
        <Text accessibilityRole="header" style={styles.title}>{quiz.title}</Text>
        <Text style={styles.note}>No questions yet. Check back soon.</Text>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <Text accessibilityRole="header" style={styles.title}>{quiz.title}</Text>
        <Text style={styles.note}>{`Pass with ${passMark} of ${questions.length}`}</Text>
        {best ? <Text style={styles.note}>{`Best so far: ${best.score} of ${best.total}`}</Text> : null}
      </Card>
      {result ? (
        <Card style={[styles.result, { borderColor: result.passed ? tokens.colors.mint : tokens.colors.coral }]}>
          <Text accessibilityRole="header" style={styles.score}>{`${result.score} of ${result.total}`}</Text>
          <Text style={[styles.verdict, { color: result.passed ? tokens.colors.mintDark : tokens.colors.coralDark }]}>
            {result.passed ? 'Passed' : 'Not yet'}
          </Text>
        </Card>
      ) : null}
      {questions.map((q, i) => {
        const mark = result?.results?.[q.id];
        return (
          <Card key={q.id}>
            <Text style={styles.question}>{`${i + 1}. ${q.questionText}`}</Text>
            {result && mark !== undefined ? (
              <Text style={[styles.mark, { color: mark ? tokens.colors.mintDark : tokens.colors.coralDark }]}>
                {mark ? 'Right' : 'Wrong'}
              </Text>
            ) : null}
            <View accessibilityRole="radiogroup" accessibilityLabel={`Question ${i + 1}`}>
              {(q.choices || []).map((c) => (
                <Choice
                  key={c}
                  label={c}
                  n={i + 1}
                  checked={answers[q.id] === c}
                  disabled={busy || !!result}
                  onPress={() => setAnswers((prev) => ({ ...prev, [q.id]: c }))}
                />
              ))}
            </View>
          </Card>
        );
      })}
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      {result ? (
        <Button label="Try again" variant="sun" onPress={tryAgain} />
      ) : (
        <Button label="Submit answers" variant="mint" busy={busy} disabled={!complete} onPress={submit} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.heading, fontSize: tokens.type.h1, color: tokens.colors.text },
  note: { fontFamily: fonts.body, fontSize: tokens.type.body, color: tokens.colors.muted, marginTop: tokens.space(2) },
  question: { fontFamily: fonts.bodyBold, fontSize: tokens.type.body, color: tokens.colors.text, marginBottom: tokens.space(2) },
  choice: {
    minHeight: tokens.minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space(3),
    paddingHorizontal: tokens.space(3),
    marginTop: tokens.space(2),
    borderRadius: tokens.radii.pill,
    borderWidth: 2,
    borderColor: tokens.colors.sky,
    backgroundColor: tokens.colors.white,
  },
  choiceOn: { backgroundColor: '#E3F2FE' },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: tokens.colors.sky },
  dotOn: { backgroundColor: tokens.colors.sky },
  choiceText: { flex: 1, fontFamily: fonts.body, fontSize: tokens.type.body, color: tokens.colors.text },
  result: { borderWidth: 3, alignItems: 'center' },
  score: { fontFamily: fonts.heading, fontSize: tokens.type.h1, color: tokens.colors.text },
  verdict: { fontFamily: fonts.heading, fontSize: tokens.type.h2, marginTop: tokens.space(1) },
  mark: { fontFamily: fonts.bodyBold, fontSize: tokens.type.body, marginBottom: tokens.space(1) },
  error: { fontFamily: fonts.bodyBold, fontSize: tokens.type.body, color: tokens.colors.coralDark },
});
