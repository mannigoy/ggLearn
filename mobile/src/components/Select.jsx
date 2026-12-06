import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fonts } from '../theme/fonts';
import { tokens } from '../theme/tokens';

/** Inline radio rows instead of a native picker, so every option is visible and 48pt tall. */
export default function Select({ label, value, options, onChange, error, disabled }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((o) => {
          const checked = o.value === value;
          return (
            <Pressable
              key={o.value}
              accessibilityRole="radio"
              accessibilityLabel={o.label}
              accessibilityState={{ checked, disabled: !!disabled }}
              disabled={disabled}
              onPress={() => onChange(o.value)}
              style={[styles.row, checked && styles.rowOn, disabled && styles.off]}
            >
              <View style={[styles.dot, checked && styles.dotOn]} />
              <Text style={styles.text}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: tokens.space(3) },
  label: { fontFamily: fonts.bodyBold, fontSize: tokens.type.small, color: tokens.colors.text, marginBottom: tokens.space(1) },
  row: {
    minHeight: tokens.minTouch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space(3),
    paddingHorizontal: tokens.space(3),
    marginTop: tokens.space(1),
    borderRadius: tokens.radii.pill,
    borderWidth: 2,
    borderColor: '#D8D3C8',
    backgroundColor: tokens.colors.white,
  },
  rowOn: { borderColor: tokens.colors.sky, backgroundColor: '#E3F2FE' },
  off: { opacity: 0.6 },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: tokens.colors.sky },
  dotOn: { backgroundColor: tokens.colors.sky },
  text: { flex: 1, fontFamily: fonts.body, fontSize: tokens.type.body, color: tokens.colors.text },
  error: { fontFamily: fonts.bodyBold, fontSize: tokens.type.small, color: tokens.colors.coralDark, marginTop: tokens.space(1) },
});
