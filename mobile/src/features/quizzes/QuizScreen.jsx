import Screen from '../../components/Screen';
import { ErrorState, Loading } from '../../components/States';
import { useAuth } from '../../context/AuthContext.jsx';
import { ROLES } from '../../lib/constants.js';
import { isStaff } from '../../lib/roles.js';
import { useAsync } from '../../lib/useAsync.js';
import { myAttempts } from '../../services/attemptApi.js';
import { getCourse } from '../../services/courseApi.js';
import { listQuestions } from '../../services/questionApi.js';
import { getQuiz } from '../../services/quizApi.js';
import QuizPreview from './QuizPreview';
import StaffQuiz from './StaffQuiz';
import TakeQuiz from './TakeQuiz';

const byOrder = (a, b) => (a.order || 0) - (b.order || 0);

async function load(id, student) {
  const quiz = await getQuiz(id);
  const [course, questions, attempts] = await Promise.all([
    // GG Learn quizzes belong to no course.
    quiz.courseId ? getCourse(quiz.courseId) : Promise.resolve(null),
    listQuestions(id),
    student ? myAttempts(id) : Promise.resolve([]),
  ]);
  return { quiz, course, questions: [...questions].sort(byOrder), attempts };
}

// Students take the quiz, course staff edit it, anyone else sees the read-only preview.
// Nobody edits a GG Learn quiz.
export default function QuizScreen({ id }) {
  const { profile } = useAuth();
  const student = profile?.role === ROLES.STUDENT;
  const { data, error, loading, reloading, reload } = useAsync(() => load(id, student), [id, student]);

  let body;
  if (loading) body = <Loading />;
  else if (!data) body = <ErrorState message={error} onRetry={reload} />;
  else {
    const system = !!data.quiz.system;
    let view;
    if (student) {
      view = <TakeQuiz quiz={data.quiz} questions={data.questions} attempts={data.attempts} onSubmitted={reload} />;
    } else if (!system && isStaff(profile, data.course)) {
      view = <StaffQuiz quiz={data.quiz} questions={data.questions} onChanged={reload} />;
    } else {
      view = (
        <QuizPreview
          quiz={data.quiz}
          questions={data.questions}
          note={system ? 'GG Learn quizzes can’t be changed.' : undefined}
        />
      );
    }
    body = (
      <>
        {error ? <ErrorState message={error} onRetry={reload} /> : null}
        {view}
      </>
    );
  }
  const quiz = data?.quiz;
  const inLesson = !quiz || !!quiz.lessonId;
  return (
    <Screen
      back={{ label: inLesson ? 'Back to lesson' : 'Back', fallback: quiz?.lessonId ? '/lesson/' + quiz.lessonId : '/courses' }}
      refreshing={reloading} onRefresh={reload}>
      {body}
    </Screen>
  );
}
