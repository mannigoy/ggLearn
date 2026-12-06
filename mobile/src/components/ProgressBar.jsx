import { StyleSheet, View } from 'react-native';
import { tokens } from '../theme/tokens';

/** A rounded 0–100 bar. Screen readers get its value through accessibilityValue. */
export default function ProgressBar({ percent, color = tokens.colors.sky, accessibilityLabel }) {
  const now = Math.max(0, Math.min(100, Math.round(percent || 0)));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now }}
      style={styles.track}
    >
      <View style={[styles.fill, { width: `${now}%`, backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 14, borderRadius: 7, backgroundColor: '#EDE7DA', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 7 },
});
