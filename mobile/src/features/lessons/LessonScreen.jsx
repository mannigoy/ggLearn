import { router } from 'expo-router';
import Screen from '../../components/Screen';
import { ErrorState, Loading } from '../../components/States';
import { useAuth } from '../../context/AuthContext.jsx';
import { ROLES } from '../../lib/constants.js';
import { isStaff } from '../../lib/roles.js';
import { useAsync } from '../../lib/useAsync.js';
import { useReloadOnFocus } from '../../lib/useReloadOnFocus.js';
import { getCourse } from '../../services/courseApi.js';
import { listExperiments } from '../../services/experimentApi.js';
import { getLesson } from '../../services/lessonApi.js';
import { myLessonProgress, saveTicks } from '../../services/progressApi.js';
import { listQuizzes } from '../../services/quizApi.js';
import LessonDone from './LessonDone';
import LessonView from './LessonView';

async function loadBundle(id, student) {
  const lesson = await getLesson(id);
  const [course, experiments, quizzes, progress] = await Promise.all([
    getCourse(lesson.courseId),
    listExperiments(id),
    listQuizzes(id),
    student ? myLessonProgress(id) : Promise.resolve(null),
  ]);
  return { course, bundle: { lesson, courseTitle: course.title, experiments, quizzes, progress } };
}

export default function LessonScreen({ id }) {
  const { profile } = useAuth();
  const student = profile?.role === ROLES.STUDENT;
  const { data, error, loading, reloading, reload } = useAsync(() => loadBundle(id, student), [id, student]);
  // Coming back from a quiz must show the new state, so Mark as done unlocks once the quiz is passed.
  useReloadOnFocus(reload);

  let body;
  if (loading) body = <Loading />;
  else if (!data) body = <ErrorState message={error} onRetry={reload} />;
  else {
    const progress = data.bundle.progress;
    body = (
      <>
        {error ? <ErrorState message={error} onRetry={reload} /> : null}
        <LessonView
          // Remount on reload so saved ticks and completion start from the fresh data.
          key={progress ? JSON.stringify(progress) : 'staff'}
          bundle={data.bundle}
          staff={isStaff(profile, data.course)}
          onOpenQuiz={(quizId) => router.push('/quiz/' + quizId)}
          onChanged={reload}
          onSaveTicks={student ? (experimentId, steps) => saveTicks(id, experimentId, steps) : undefined}
          footer={student && progress ? <LessonDone lessonId={id} progress={progress} /> : null}
        />
      </>
    );
  }
  const course = data?.course;
  const back = {
    label: course ? `Back to course ${course.title}` : 'Back',
    fallback: course ? '/course/' + data.bundle.lesson.courseId : '/courses',
  };
  return (
    <Screen back={back} refreshing={reloading} onRefresh={reload}>
      {body}
    </Screen>
  );
}
