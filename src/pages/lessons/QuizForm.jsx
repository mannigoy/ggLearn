import { useState } from 'react';
import Field from '../../components/ui/Field.jsx';
import { validateQuiz } from '../../utils/validate.js';
import { serverErrors } from '../../utils/formErrors.js';

/**
 * Create or edit a quiz. `onSave` gets { title, passingScore }. `totalPoints` caps the passing score.
 * Pass `lessons` to let the teacher pick the quiz's lesson; `onSave` then also gets `lessonId`.
 */
export default function QuizForm({ initial, totalPoints = 0, lessons, onSave, onCancel }) {
  const [form, setForm] = useState({
    title: initial?.title ?? '',
    passingScore: initial?.passingScore ?? 0,
    lessonId: lessons?.length === 1 ? lessons[0].id : ''
  });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const found = validateQuiz(form, totalPoints);
    if (lessons && !form.lessonId) found.lessonId = 'Pick the lesson this quiz goes with.';
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const body = { title: form.title.trim(), passingScore: Number(form.passingScore) };
      await onSave(lessons ? { ...body, lessonId: form.lessonId } : body);
    } catch (err) {
      setErrors(serverErrors(err, ['title', 'passingScore']));
      setBusy(false);
    }
  };

  return (
    <form className="card" onSubmit={submit} noValidate aria-labelledby="quiz-form-title">
      <h3 id="quiz-form-title">{initial ? 'Edit quiz' : 'New quiz'}</h3>
      {errors.form && <p className="alert" role="alert">{errors.form}</p>}
      {lessons && (
        <Field id="quiz-lesson" label="Lesson" error={errors.lessonId}>
          <select id="quiz-lesson" value={form.lessonId} onChange={set('lessonId')}>
            <option value="">Choose a lesson…</option>
            {lessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}
          </select>
        </Field>
      )}
      <Field id="quiz-title" label="Title" error={errors.title}>
        <input id="quiz-title" value={form.title} onChange={set('title')} maxLength={120} />
      </Field>
      <Field id="quiz-passing" label="Passing score" error={errors.passingScore}>
        <input
          id="quiz-passing"
          type="number"
          inputMode="numeric"
          min={0}
          max={totalPoints > 0 ? totalPoints : undefined}
          step={1}
          value={form.passingScore}
          onChange={set('passingScore')}
        />
      </Field>
      <div className="form-actions">
        <button type="submit" className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save quiz'}</button>
        <button type="button" className="btn plain" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}
