import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import Screen from '../../components/Screen';
import { Empty, ErrorState, Loading } from '../../components/States';
import { useAuth } from '../../context/AuthContext.jsx';
import { ROLES } from '../../lib/constants.js';
import { useAsync } from '../../lib/useAsync.js';
import { useReloadOnFocus } from '../../lib/useReloadOnFocus.js';
import { listCourses } from '../../services/courseApi.js';
import { fonts } from '../../theme/fonts';
import { tokens } from '../../theme/tokens';
import CourseCard from './CourseCard';

// Read-only for now: teachers open a course to build its quizzes. Creating and editing
// courses stays on the website until the rest of mobile Phase 2 lands.
export default function StaffCourses() {
  const { profile } = useAuth();
  const admin = profile?.role === ROLES.ADMIN;
  const { data, error, loading, reloading, reload } = useAsync(
    () => (admin ? listCourses() : listCourses({ mine: true })),
    [admin],
  );
  useReloadOnFocus(reload);

  let body;
  if (loading) body = <Loading />;
  else if (!data) body = <ErrorState message={error} onRetry={reload} />;
  else {
    body = (
      <>
        {error ? <ErrorState message={error} onRetry={reload} /> : null}
        <Text accessibilityRole="header" style={styles.heading}>{admin ? 'All courses' : 'My courses'}</Text>
        {data.length === 0 ? (
          <Empty title="No courses yet.">Create one on the GG Learn website.</Empty>
        ) : (
          data.map((c) => <CourseCard key={c.id} course={c} onPress={() => router.push('/course/' + c.id)} />)
        )}
      </>
    );
  }
  return (
    <Screen title="Courses" refreshing={reloading} onRefresh={reload}>
      {body}
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { fontFamily: fonts.heading, fontSize: tokens.type.h2, color: tokens.colors.text },
});
