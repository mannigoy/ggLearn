import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Button from '../../components/Button';
import Card from '../../components/Card';
import ListEditor from '../../components/ListEditor';
import Select from '../../components/Select';
import TextInputField from '../../components/TextInputField';
import { serverErrors } from '../../lib/formErrors.js';
import { validateQuestion } from '../../lib/validate.js';
import { fonts } from '../../theme/fonts';
import { tokens } from '../../theme/tokens';

/** Create or edit a question. `onSave` gets { questionText, choices, correctAnswer }, all trimmed. */
export default function QuestionForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState({
    questionText: initial?.questionText ?? '',
    choices: initial?.choices?.length ? initial.choices : ['', ''],
    correctAnswer: initial?.correctAnswer ?? '',
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  // Editing or removing the selected choice clears the selection (compared on trimmed text).
  const setChoices = (choices) =>
    setForm((f) => ({
      ...f,
      choices,
      correctAnswer: choices.some((c) => c.trim() === f.correctAnswer) ? f.correctAnswer : '',
    }));
  const options = [...new Set(form.choices.map((c) => c.trim()).filter(Boolean))].map((c) => ({ value: c, label: c }));

  const submit = async () => {
    if (busy) return;
    const found = validateQuestion(form);
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await onSave({
        questionText: form.questionText.trim(),
        choices: form.choices.map((c) => c.trim()),
        correctAnswer: form.correctAnswer.trim(),
      });
    } catch (err) {
      setErrors(serverErrors(err, ['questionText', 'choices', 'correctAnswer']));
      setBusy(false);
    }
  };

  return (
    <Card>
      <Text accessibilityRole="header" style={styles.title}>{initial ? 'Edit question' : 'New question'}</Text>
      {errors.form ? <Text accessibilityRole="alert" style={styles.error}>{errors.form}</Text> : null}
      <TextInputField
        label="Question"
        value={form.questionText}
        onChangeText={(v) => setForm((f) => ({ ...f, questionText: v }))}
        error={errors.questionText}
        multiline
        maxLength={500}
      />
      <ListEditor
        label="Choices"
        itemLabel="Choice"
        items={form.choices}
        onChange={setChoices}
        addLabel="Add a choice"
        max={6}
        error={errors.choices}
      />
      <Select
        label="Correct answer"
        value={form.correctAnswer}
        options={options}
        onChange={(v) => setForm((f) => ({ ...f, correctAnswer: v }))}
        error={errors.correctAnswer}
        disabled={busy}
      />
      <View style={styles.actions}>
        <Button label="Save question" variant="mint" busy={busy} onPress={submit} />
        <Button label="Cancel" variant="plain" disabled={busy} onPress={onCancel} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.heading, fontSize: tokens.type.h2, color: tokens.colors.text, marginBottom: tokens.space(3) },
  error: { fontFamily: fonts.bodyBold, fontSize: tokens.type.body, color: tokens.colors.coralDark, marginBottom: tokens.space(2) },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.space(2) },
});
