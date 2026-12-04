import { StyleSheet, Text, TextInput, View } from 'react-native';
import { fonts } from '../theme/fonts';
import { tokens } from '../theme/tokens';
import Button from './Button';

/** Edits a list of short texts: one input per row, with reorder and remove. Always keeps one row. */
export default function ListEditor({ label, items, onChange, addLabel = 'Add another', itemLabel = 'Item', max = 30, error }) {
  const rows = items.length ? items : [''];
  const edit = (i, value) => onChange(rows.map((item, n) => (n === i ? value : item)));
  const remove = (i) => onChange(rows.length > 1 ? rows.filter((_, n) => n !== i) : ['']);
  const move = (i, step) => {
    const next = [...rows];
    [next[i], next[i + step]] = [next[i + step], next[i]];
    onChange(next);
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      {rows.map((item, i) => {
        const name = `${itemLabel} ${i + 1}`;
        return (
          <View key={i} style={styles.row}>
            <TextInput
              accessibilityLabel={name}
              value={item}
              onChangeText={(v) => edit(i, v)}
              placeholderTextColor={tokens.colors.muted}
              style={styles.input}
            />
            <View style={styles.buttons}>
              <Button small variant="plain" label="Up" accessibilityLabel={`Move ${name} up`} disabled={i === 0} onPress={() => move(i, -1)} />
              <Button small variant="plain" label="Down" accessibilityLabel={`Move ${name} down`} disabled={i === rows.length - 1} onPress={() => move(i, 1)} />
              <Button small variant="coral" label="Remove" accessibilityLabel={`Remove ${name}`} onPress={() => remove(i)} />
            </View>
          </View>
        );
      })}
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      <Button small variant="plain" label={addLabel} disabled={rows.length >= max} onPress={() => onChange([...rows, ''])} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: tokens.space(3), gap: tokens.space(2) },
  label: { fontFamily: fonts.bodyBold, fontSize: tokens.type.small, color: tokens.colors.text },
  row: { gap: tokens.space(1) },
  input: {
    minHeight: tokens.minTouch,
    borderWidth: 2,
    borderColor: '#D8D3C8',
    borderRadius: tokens.radii.card / 2,
    paddingHorizontal: tokens.space(3),
    fontFamily: fonts.body,
    fontSize: tokens.type.body,
    color: tokens.colors.text,
    backgroundColor: tokens.colors.white,
  },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.space(2) },
  error: { fontFamily: fonts.bodyBold, fontSize: tokens.type.small, color: tokens.colors.coralDark },
});
