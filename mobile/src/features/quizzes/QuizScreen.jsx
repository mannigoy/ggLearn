import Screen from '../../components/Screen';
import { ErrorState, Loading } from '../../components/States';
import { useAuth } from '../../context/AuthContext.jsx';
import { ROLES } from '../../lib/constants.js';
import { useAsync } from '../../lib/useAsync.js';
import { myAttempts } from '../../services/attemptApi.js';
import { getCourse } from '../../services/courseApi.js';
import { listQuestions } from '../../services/questionApi.js';
import { getQuiz } from '../../services/quizApi.js';
import QuizPreview from './QuizPreview';
import TakeQuiz from './TakeQuiz';

const byOrder = (a, b) => (a.order || 0) - (b.order || 0);

async function load(id, student) {
  const quiz = await getQuiz(id);
  const [course, questions, attempts] = await Promise.all([
    getCourse(quiz.courseId),
    listQuestions(id),
    student ? myAttempts(id) : Promise.resolve([]),
  ]);
  return { quiz, course, questions: [...questions].sort(byOrder), attempts };
}

// Students take the quiz. Everyone else sees the read-only preview.
export default function QuizScreen({ id }) {
  const { profile } = useAuth();
  const student = profile?.role === ROLES.STUDENT;
  const { data, error, loading, reloading, reload } = useAsync(() => load(id, student), [id, student]);

  let body;
  if (loading) body = <Loading />;
  else if (!data) body = <ErrorState message={error} onRetry={reload} />;
  else {
    const view = student ? (
      <TakeQuiz quiz={data.quiz} questions={data.questions} attempts={data.attempts} onSubmitted={reload} />
    ) : (
      <QuizPreview quiz={data.quiz} questions={data.questions} />
    );
    body = (
      <>
        {error ? <ErrorState message={error} onRetry={reload} /> : null}
        {view}
      </>
    );
  }
  const lessonId = data?.quiz?.lessonId;
  return (
    <Screen
      back={{ label: 'Back to lesson', fallback: lessonId ? '/lesson/' + lessonId : '/courses' }}
      refreshing={reloading} onRefresh={reload}>
      {body}
    </Screen>
  );
}
