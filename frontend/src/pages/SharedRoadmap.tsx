import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../api/axiosClient';

type Outline = { goal: string; phases: { title: string; titles: string[] }[] };

export default function SharedRoadmap() {
  const { token } = useParams();
  const [outline, setOutline] = useState<Outline | null>();
  useEffect(() => {
    const controller = new AbortController();
    setOutline(undefined);
    api.get('/roadmaps/shared/' + encodeURIComponent(token || ''), { signal: controller.signal })
      .then(({data}) => setOutline(data.data))
      .catch(() => { if (!controller.signal.aborted) setOutline(null); });
    return () => controller.abort();
  }, [token]);
  return <main className="roadmap-detail-shell study-tools">
    <p>Shared learning plan · Read only</p>
    <h1>{outline?.goal ?? (outline === null ? 'This link is unavailable' : 'Loading roadmap…')}</h1>
    {outline?.phases.map((phase, i) => <section className="outline-phase card-flat p-5 mt-4" key={i}>
      <h2>{i + 1}. {phase.title}</h2>
      <ol>{phase.titles.map((title, j) => <li key={j}>{title}</li>)}</ol>
    </section>)}
  </main>;
}
