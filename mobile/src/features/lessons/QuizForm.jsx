import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Button from '../../components/Button';
import Card from '../../components/Card';
import TextInputField from '../../components/TextInputField';
import { serverErrors } from '../../lib/formErrors.js';
import { validateQuiz } from '../../lib/validate.js';
import { fonts } from '../../theme/fonts';
import { tokens } from '../../theme/tokens';

/** Create or edit a quiz. `onSave` gets { title, passingScore }. `totalPoints` caps the passing score. */
export default function QuizForm({ initial, totalPoints = 0, onSave, onCancel }) {
  const [form, setForm] = useState({
    title: initial?.title ?? '',
    passingScore: String(initial?.passingScore ?? 0),
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = async () => {
    if (busy) return;
    const found = validateQuiz(form, totalPoints);
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await onSave({ title: form.title.trim(), passingScore: Number(form.passingScore) });
    } catch (err) {
      setErrors(serverErrors(err, ['title', 'passingScore']));
      setBusy(false);
    }
  };

  return (
    <Card>
      <Text accessibilityRole="header" style={styles.title}>{initial ? 'Edit quiz' : 'New quiz'}</Text>
      {errors.form ? <Text accessibilityRole="alert" style={styles.error}>{errors.form}</Text> : null}
      <TextInputField label="Title" value={form.title} onChangeText={set('title')} error={errors.title} maxLength={120} />
      <TextInputField
        label="Passing score"
        value={form.passingScore}
        onChangeText={set('passingScore')}
        error={errors.passingScore}
        keyboardType="number-pad"
      />
      <View style={styles.actions}>
        <Button label="Save quiz" variant="mint" busy={busy} onPress={submit} />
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
