import { useEffect, useState } from 'react';
import api from '../api/axiosClient';
import type { Phase, Roadmap } from '../store/roadmapStore';
import { studyPlan } from '../utils/plan';

function Sharing({ id }: { id: string }) {
  const [token, setToken] = useState<string | null>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const path = '/roadmaps/' + id + '/share';
  async function update(enabled?: boolean) {
    setBusy(true);
    setMessage('');
    try {
      const result = enabled === undefined ? await api.get(path) : await api.patch(path, { enabled });
      setToken(result.data.token);
    } catch { setMessage('Could not update sharing. Please try again.'); }
    finally { setBusy(false); }
  }
  const link = location.origin + '/shared/' + token;
  return <details onToggle={e => { if (e.currentTarget.open && token === undefined && !busy) void update(); }}>
    <summary>Share outline</summary>
    <p>Anyone with the link can see your goal, phase names and milestone titles, including future edits. Notes and progress stay private.</p>
    {token && <input className="input-field" aria-label="Public link" value={link} readOnly onFocus={e => e.target.select()} />}
    <div className="flex flex-wrap gap-2">
      {token && <button className="btn-primary" onClick={async () => {
        try { await navigator.clipboard.writeText(link); setMessage('Link copied'); }
        catch { setMessage('Select the link above to copy it.'); }
      }}>Copy link</button>}
      <button className="btn-ghost" disabled={busy} onClick={() => update(token === undefined ? undefined : !token)}>
        {busy ? 'Please wait…' : token === undefined ? 'Check link' : token ? 'Revoke link' : 'Create public link'}
      </button>
    </div>
    <p role="status">{message}</p>
  </details>;
}

export default function RoadmapTools({ map, phases }: { map: Roadmap; phases: Phase[] }) {
  const [exercises, setExercises] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const plan = studyPlan(map, phases);
  const completed = phases.flatMap(p => p.milestones).filter(m => m.isCompleted);
  const signature = completed.map(m => m._id).join(',');
  useEffect(() => { setExercises([]); setFailed(false); }, [signature]);
  async function revise() {
    setBusy(true);
    setFailed(false);
    try {
      const result = await api.post('/roadmaps/' + map._id + '/revision');
      setExercises(result.data.exercises);
    } catch { setFailed(true); }
    finally { setBusy(false); }
  }
  return <section className="study-tools card-flat mb-5">
    {map.status === 'active' && plan && plan.schedule.length > 0 &&
      <details key={String(plan.missed > 0)} open={plan.missed > 0}>
        <summary>{plan.missed ? 'Catch-up plan · ' + plan.missed + ' overdue' : 'Study schedule'} · {plan.schedule.length} left</summary>
        <p>{plan.expired ? 'Your original deadline passed. Resume with one milestone per day.' :
          plan.missed ? 'Remaining milestones have been redistributed through ' + plan.deadline.toLocaleDateString() + '.' :
          'Milestones are spaced evenly through ' + plan.deadline.toLocaleDateString() + '.'}</p>
        <ol className="study-list">{plan.schedule.map(({task,date}) =>
          <li key={task._id}><time>{date.toLocaleDateString()}</time> {task.title}</li>)}</ol>
      </details>}
    <details>
      <summary>AI revision</summary>
      {completed.length ? <>
        <p>Send up to 10 recently completed milestone titles to Gemini for practice questions.</p>
        <button className="btn-primary" disabled={busy} onClick={revise}>{busy ? 'Preparing exercises…' : 'Generate practice'}</button>
        {failed && <p role="alert">Practice unavailable. Try again later.</p>}
        <ol>{exercises.map((exercise, i) => <li key={i}>{exercise}</li>)}</ol>
      </> : <p>Complete your first milestone to unlock revision.</p>}
    </details>
    <Sharing id={map._id} />
  </section>;
}
