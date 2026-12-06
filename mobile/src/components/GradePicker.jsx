import { StyleSheet, Text, View } from 'react-native';
import { GRADES } from '../lib/constants.js';
import { fonts } from '../theme/fonts';
import { tokens } from '../theme/tokens';
import Chip from './Chip';

export const gradeLabel = (grade) => (grade === 'K' ? 'Kindergarten' : `Grade ${grade}`);

/** K to 6 as radio chips. Used on sign-up and on the Me tab. */
export default function GradePicker({ label, value, onChange, error }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.chips}>
        {GRADES.map((g) => (
          <Chip
            key={g}
            role="radio"
            label={g}
            accessibilityLabel={gradeLabel(g)}
            selected={value === g}
            onPress={() => onChange(g)}
          />
        ))}
      </View>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: tokens.space(3) },
  label: { fontFamily: fonts.bodyBold, fontSize: tokens.type.small, color: tokens.colors.text, marginBottom: tokens.space(1) },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: tokens.space(2) },
  error: { fontFamily: fonts.bodyBold, fontSize: tokens.type.small, color: tokens.colors.coralDark, marginTop: tokens.space(1) },
});
