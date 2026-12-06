import { useState } from 'react';
import Confirm from '../../components/ui/Confirm.jsx';
import { Empty, ErrorState, Loading } from '../../components/ui/States.jsx';
import { useAsync } from '../../hooks/useAsync.js';
import { enroll, listRoster, listStudents, unenroll } from '../../services/enrollmentApi.js';
import { courseMastery } from '../../services/masteryApi.js';
import { TOPICS } from '../../constants/index.js';
import { LEVEL_LABELS, levelClass, needsHelpText, pct, rowsByStudent } from '../../utils/mastery.js';

const day = (iso) => (iso ? new Date(iso).toLocaleDateString() : '');

/** One chip per topic: "Life Science: Mastered 85%". */
function MasteryChips({ topics }) {
  if (!topics) return null;
  return (
    <span className="mastery-chips">
      {topics.map((t) => (
        <span key={t.topic} className={`chip ${levelClass(t.level)}`}>
          {TOPICS[t.topic] || t.topic}: {LEVEL_LABELS[t.level] || t.level}
          {t.percent != null && ` ${t.percent}%`}
        </span>
      ))}
    </span>
  );
}

/** The teacher dashboard numbers for one student: lessons done, quiz accuracy, topic levels, needs help. */
function StudentProgress({ row }) {
  if (!row) return null;
  const help = needsHelpText(row.needsHelp);
  return (
    <span className="student-progress">
      <small>
        {row.lessonsCompleted} of {row.lessonsTotal} lessons done · Quizzes {pct(row.teacherAccuracy)} · GG Learn {pct(row.systemAccuracy)}
      </small>
      {help && <small className="needs-help">{help}</small>}
      <MasteryChips topics={row.topics} />
    </span>
  );
}

export default function StudentsTab({ courseId }) {
  const roster = useAsync(() => listRoster(courseId), [courseId]);
  const students = useAsync(() => listStudents(), []);
  const mastery = useAsync(() => courseMastery(courseId), [courseId]);
  const [pick, setPick] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (action) => {
    if (busy) return;
    setMessage('');
    setBusy(true);
    try {
      await action();
      roster.reload();
      mastery.reload();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  };

  const add = () => {
    if (!pick) return;
    run(async () => {
      await enroll(courseId, pick);
      setPick('');
    });
  };

  if (roster.loading) return <section className="card"><Loading label="Loading students…" /></section>;
  if (!roster.data) return <section className="card"><ErrorState message={roster.error} onRetry={roster.reload} /></section>;

  const enrolled = new Set(roster.data.map((r) => r.studentUid));
  const progressFor = rowsByStudent(mastery.data);
  const available = (students.data ?? []).filter((s) => !enrolled.has(s.uid));

  return (
    <section className="card" aria-label="Students">
      <h2>Students</h2>
      <div className="field">
        <label htmlFor="add-student">Add a student</label>
        <select id="add-student" value={pick} onChange={(e) => setPick(e.target.value)} disabled={busy}>
          <option value="">Pick a student</option>
          {available.map((s) => <option key={s.uid} value={s.uid}>{s.name}</option>)}
        </select>
      </div>
      <button type="button" className="btn small" disabled={busy || !pick} onClick={add}>Add</button>
      {roster.error && <ErrorState message={roster.error} onRetry={roster.reload} />}
      {students.error && <p className="alert" role="alert">{students.error}</p>}
      {message && <p className="alert" role="alert">{message}</p>}
      {mastery.error && !mastery.data && <p className="muted" role="note">Mastery couldn’t load.</p>}
      {roster.data.length === 0 ? (
        <Empty title="No students yet">Add a student above.</Empty>
      ) : (
        <ul className="plain-list">
          {roster.data.map((r) => (
            <li key={r.studentUid} className="item">
              <span className="grow">
                <b>{r.studentName}</b>
                <small className="muted">Joined {day(r.enrolledAt)}</small>
                <StudentProgress row={progressFor[r.studentUid]} />
              </span>
              <Confirm
                label={<>Remove<span className="sr-only"> {r.studentName}</span></>}
                onYes={() => run(() => unenroll(courseId, r.studentUid))}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
