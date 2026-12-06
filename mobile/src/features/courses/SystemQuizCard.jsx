import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Card from '../../components/Card';
import Icon from '../../components/Icon';
import { useAsync } from '../../lib/useAsync.js';
import { listSystemQuizzes } from '../../services/quizApi.js';
import { fonts } from '../../theme/fonts';
import { tokens } from '../../theme/tokens';
import { quizSummary } from '../lessons/LessonView';

// The GG Learn quiz for a course's topic. It is extra practice, so while loading, on an error,
// or when there is none, it simply shows nothing.
export default function SystemQuizCard({ topic }) {
  const { data } = useAsync(listSystemQuizzes, []);
  const quiz = (data || []).find((q) => q.topic === topic);
  if (!quiz) return <View testID={data ? 'system-quiz-none' : undefined} />;
  return (
    <Card>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open GG Learn quiz ${quiz.title}`}
        onPress={() => router.push('/quiz/' + quiz.id)}
        style={styles.row}
      >
        <Icon name="quiz" color={tokens.colors.sky} size={36} />
        <View style={styles.text}>
          <Text style={styles.label}>GG Learn quiz</Text>
          <Text style={styles.title}>{quiz.title}</Text>
          <Text style={styles.meta}>{quizSummary(quiz)}</Text>
        </View>
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: tokens.minTouch, flexDirection: 'row', alignItems: 'center', gap: tokens.space(3) },
  text: { flex: 1 },
  label: { fontFamily: fonts.bodyBold, fontSize: tokens.type.small, color: tokens.colors.skyDark },
  title: { fontFamily: fonts.heading, fontSize: tokens.type.h2, color: tokens.colors.text },
  meta: { fontFamily: fonts.body, fontSize: tokens.type.small, color: tokens.colors.muted },
});
