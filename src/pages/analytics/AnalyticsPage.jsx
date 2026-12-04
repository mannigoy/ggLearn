import { ErrorState, Loading } from '../../components/ui/States.jsx';
import { TOPICS } from '../../constants/index.js';
import { useAsync } from '../../hooks/useAsync.js';
import { getAnalytics } from '../../services/analyticsApi.js';
import { statTiles } from '../../utils/analytics.js';
import { pct } from '../../utils/mastery.js';

/** Admins: science across the whole platform. Topics are listed most popular (most enrolled) first. */
export default function AnalyticsPage() {
  const stats = useAsync(getAnalytics, []);

  if (stats.loading) return <section className="card"><Loading label="Loading analytics…" /></section>;
  if (!stats.data) return <section className="card"><ErrorState message={stats.error} onRetry={stats.reload} /></section>;
  const data = stats.data;

  return (
    <>
      <section className="card" aria-labelledby="analytics-title">
        <h1 id="analytics-title">Analytics</h1>
        {stats.error && <ErrorState message={stats.error} onRetry={stats.reload} />}
        <ul className="stat-tiles">
          {statTiles(data).map((t) => (
            <li key={t.label} className="stat-tile">
              <b>{t.value}</b>
              <span>{t.label}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card" aria-labelledby="topics-title">
        <h2 id="topics-title">Topics, most popular first</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Topic</th>
                <th scope="col">Courses</th>
                <th scope="col">Enrollments</th>
                <th scope="col">Lessons completed</th>
                <th scope="col">Quiz attempts</th>
                <th scope="col">Accuracy</th>
              </tr>
            </thead>
            <tbody>
              {data.topics.map((t) => (
                <tr key={t.topic}>
                  <th scope="row">{TOPICS[t.topic] || t.topic}</th>
                  <td>{t.courses}</td>
                  <td>{t.enrollments}</td>
                  <td>{t.lessonsCompleted}</td>
                  <td>{t.attempts}</td>
                  <td>{pct(t.accuracy)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card" aria-labelledby="courses-title">
        <h2 id="courses-title">Most popular courses</h2>
        {data.topCourses.length === 0 ? (
          <p className="muted">No courses yet.</p>
        ) : (
          <ol className="plain-list">
            {data.topCourses.map((c) => (
              <li key={c.courseId} className="item">
                <span className="grow">
                  <b>{c.title}</b>
                  <small className="muted">{TOPICS[c.topic] || c.topic}</small>
                </span>
                <span>{c.enrollments} enrolled</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </>
  );
}
