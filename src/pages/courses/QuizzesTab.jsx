import { useState } from 'react';
import Confirm from '../../components/ui/Confirm.jsx';
import { Empty, ErrorState, Loading } from '../../components/ui/States.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { listLessons } from '../../services/lessonApi.js';
import { createQuiz, deleteQuiz, listQuizzes, updateQuiz } from '../../services/quizApi.js';
import QuizForm from '../lessons/QuizForm.jsx';

const byOrder = (a, b) => (a.order ?? 0) - (b.order ?? 0);
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

/** Every quiz in the course, lesson by lesson. A quiz always belongs to a lesson, so adding one asks which. */
export default function QuizzesTab({ courseId, go }) {
  const data = useAsync(async () => {
    const lessons = (await listLessons(courseId)).slice().sort(byOrder);
    const perLesson = await Promise.all(lessons.map((l) => listQuizzes(l.id)));
    const quizzes = perLesson.flatMap((list, i) => list.map((q) => ({ ...q, lessonTitle: lessons[i].title })));
    return { lessons, quizzes };
  }, [courseId]);
  const [editing, setEditing] = useState(null); // null, 'new' or a quiz id
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);

  // A new quiz has no questions yet, so open it straight away to add some.
  const add = async ({ lessonId, ...body }) => {
    const quiz = await createQuiz(lessonId, body);
    go({ name: 'quiz', id: quiz.id });
  };

  const save = async (body) => {
    await updateQuiz(editing, body);
    setEditing(null);
    data.reload();
  };

  const remove = async (quiz) => {
    if (busy) return;
    setActionError('');
    setBusy(true);
    try {
      await deleteQuiz(quiz.id);
    } catch (err) {
      setActionError(err.message);
    } finally {
      data.reload();
      setBusy(false);
    }
  };

  if (editing === 'new') {
    return <QuizForm lessons={data.data.lessons} onSave={add} onCancel={() => setEditing(null)} />;
  }
  if (editing) {
    const initial = data.data.quizzes.find((q) => q.id === editing);
    return (
      <QuizForm initial={initial} totalPoints={initial?.totalPoints ?? 0} onSave={save} onCancel={() => setEditing(null)} />
    );
  }

  const hasLessons = Boolean(data.data?.lessons.length);
  let body;
  if (data.loading) body = <Loading label="Loading quizzes…" />;
  else if (!data.data) body = <ErrorState message={data.error} onRetry={data.reload} />;
  else if (!hasLessons) {
    body = <Empty title="Add a lesson first">Each quiz goes with a lesson. Add one in the Lessons tab.</Empty>;
  } else if (data.data.quizzes.length === 0) {
    body = <Empty title="No quizzes yet">Add the first quiz.</Empty>;
  } else {
    body = (
      <ul className="plain-list">
        {data.data.quizzes.map((q) => (
          <li key={q.id} className="item course-card">
            <button type="button" className="course-open grow" onClick={() => go({ name: 'quiz', id: q.id })}>
              <b>{q.title}</b>
              <small>{q.lessonTitle} · {plural(q.totalPoints, 'question')} · pass with {q.passingScore}</small>
            </button>
            <div className="admin-role">
              <button type="button" className="btn small plain" disabled={busy} onClick={() => setEditing(q.id)}>
                Edit<span className="sr-only"> {q.title}</span>
              </button>
              <Confirm label={<>Delete<span className="sr-only"> {q.title}</span></>} onYes={() => remove(q)} />
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section className="card" aria-label="Quizzes">
      <div className="page-head">
        <h2>Quizzes</h2>
        {hasLessons && <button type="button" className="btn" onClick={() => setEditing('new')}>Add quiz</button>}
      </div>
      {actionError && <p className="alert" role="alert">{actionError}</p>}
      {data.data && data.error && <ErrorState message={data.error} onRetry={data.reload} />}
      {body}
    </section>
  );
}
