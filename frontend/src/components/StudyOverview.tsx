import { Weave } from './Brand';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axiosClient';
import useAuthStore from '../store/authStore';
import { dailyReminder } from '../utils/calendarExport';
import { dayNumber } from '../utils/plan';
import type { ActivityStats, Milestone, Roadmap } from '../store/roadmapStore';

function NextUp({ roadmap, pinned }: { roadmap: Roadmap; pinned: boolean }) {
  const [task, setTask] = useState<Milestone | null>();
  useEffect(() => {
    const controller = new AbortController();
    api.get('/roadmaps/' + roadmap._id + '/next', { signal: controller.signal })
      .then(({ data }) => setTask(data.data.milestone))
      .catch(() => { if (!controller.signal.aborted) setTask(null); });
    return () => controller.abort();
  }, [roadmap._id]);

  return <section className="next-up"><Weave />
    <span className="eyebrow">{pinned ? 'Pinned roadmap' : 'Up next'} · {roadmap.goal}</span>
    <h2>{task?.title || (task === undefined ? 'Finding your next milestone…' : roadmap.goal)}</h2>
    {task?.microFirstStep && <p>{task.microFirstStep}</p>}
    <Link to={'/roadmaps/' + roadmap._id}>{task ? 'Continue learning' : 'Open roadmap'} <span aria-hidden="true">→</span></Link>
  </section>;
}

function Activity({ stats }: { stats: ActivityStats }) {
  const now = new Date();
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now);
    date.setUTCDate(now.getUTCDate() - 6 + i);
    const key = date.toISOString().slice(0, 10);
    return { key, day: date.toLocaleDateString('en', { weekday: 'short', timeZone: 'UTC' }),
      count: stats.activityByDate[key] ?? 0 };
  });
  const peak = Math.max(1, ...days.map(d => d.count));
  const total = days.reduce((sum, day) => sum + day.count, 0);
  return <>
    <h2>{total} milestone{total === 1 ? '' : 's'} completed</h2>
    <div className="week-bars">{days.map(d =>
      <div key={d.key} title={d.key + ' · ' + d.count}>
        <strong>{d.count}</strong>
        <i style={{ height: d.count ? 6 + 48 * d.count / peak : 3, opacity: d.count ? 1 : 0.22 }} />
        {d.day}
      </div>)}</div>
  </>;
}

function StudyLog({ stats }: { stats: ActivityStats }) {
  const user = useAuthStore(s => s.user);
  const key = 'goalweave:target:' + user?._id;
  const [target, setTarget] = useState(Number(localStorage.getItem(key)) || 1);
  const [time, setTime] = useState('18:00');
  const history = stats.history || [];
  const today = dayNumber(new Date());
  const done = history.filter(item => dayNumber(new Date(item.completedAt)) === today).length;
  return <div className="study-tools card-flat study-log">
    <details name="study-log">
      <summary>Daily target · {done}/{target} milestones {done >= target ? '✓' : ''}</summary>
      <div className="flex gap-3 flex-wrap items-end">
        <label>Milestones per day<select className="input-field" value={target} onChange={e => {
          setTarget(Number(e.target.value));
          localStorage.setItem(key, e.target.value);
        }}>{Array.from({length:10}, (_,i) => <option key={i}>{i + 1}</option>)}</select></label>
        <label>Reminder time<input className="input-field" type="time" value={time} onChange={e => setTime(e.target.value)} /></label>
        <button className="btn-primary" disabled={!time} onClick={() => dailyReminder(time, target)}>Download daily reminder</button>
      </div>
      <p>Target saved in this browser. Import the file into your calendar to enable a daily alert in local time. Edit or remove the recurring event there.</p>
    </details>
    <details name="study-log">
      <summary>Learning history · {stats.totalCompletedMilestones} completed</summary>
      <p>{stats.completedRoadmaps} of {stats.totalRoadmaps} roadmaps completed · Best streak of {stats.longestStreak} days</p>
      {history.length ? <ol className="study-list">{history.map((entry,i) =>
        <li key={i}><time>{new Date(entry.completedAt).toLocaleDateString()}</time> {entry.title}</li>)}</ol> :
        <p>No dated completions yet.</p>}
    </details>
  </div>;
}

export default function StudyOverview({ focus, pinned }: { focus?: Roadmap; pinned: boolean }) {
  const [stats, setStats] = useState<ActivityStats | null>();
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    api.get('/roadmaps/activity-stats', { signal: controller.signal })
      .then(({ data }) => setStats(data.data))
      .catch(() => { if (!controller.signal.aborted) setStats(null); });
    return () => controller.abort();
  }, [attempt]);
  return <div className="study-overview">
    {focus ? <NextUp key={focus._id} roadmap={focus} pinned={pinned} /> :
      <section className="next-up"><Weave /><span className="eyebrow">Learning plan</span>
        <h2>Choose your next goal</h2>
        <Link to="/new">Explore templates →</Link>
      </section>}
    <section className="week card-flat">
      <span className="eyebrow">Last 7 days · UTC</span>
      {stats ? <Activity stats={stats} /> : stats === null ?
        <button className="btn-ghost" onClick={() => { setStats(undefined); retry(attempt + 1); }}>Retry activity</button> :
        <p>Loading activity…</p>}
    </section>
    {stats && <StudyLog stats={stats} />}
  </div>;
}
