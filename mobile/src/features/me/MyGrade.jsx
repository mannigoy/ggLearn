import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import Card from '../../components/Card';
import GradePicker from '../../components/GradePicker';
import { useAuth } from '../../context/AuthContext.jsx';
import { setMyGrade } from '../../services/profileApi.js';
import { fonts } from '../../theme/fonts';
import { tokens } from '../../theme/tokens';

/** A student's own grade, which decides their grade leaderboard. Saves on tap. */
export default function MyGrade() {
  const { profile, refreshProfile } = useAuth();
  const [picked, setPicked] = useState(null);
  const [error, setError] = useState('');
  const value = picked ?? profile?.gradeLevel ?? '';

  const choose = async (grade) => {
    if (grade === value) return;
    setPicked(grade);
    setError('');
    try {
      await setMyGrade(grade);
      await refreshProfile();
    } catch (err) {
      setPicked(null);
      setError(err.message);
    }
  };

  return (
    <Card>
      {value ? null : <Text style={styles.note}>Pick your grade to join the grade leaderboard.</Text>}
      <GradePicker label="My grade" value={value} onChange={choose} error={error} />
    </Card>
  );
}

const styles = StyleSheet.create({
  note: { fontFamily: fonts.body, fontSize: tokens.type.body, color: tokens.colors.muted, marginBottom: tokens.space(2) },
});
