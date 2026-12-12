import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import useRoadmapStore from '../store/roadmapStore';

const timeframeOptions = [
  { value: '1 week',   label: '1 Week' },
  { value: '2 weeks',  label: '2 Weeks' },
  { value: '1 month',  label: '1 Month' },
  { value: '3 months', label: '3 Months' },
  { value: '6 months', label: '6 Months' },
];

interface Blueprint {
  id: string;
  goal: string;
  timeframe: string;
  skillLevel: 'beginner' | 'intermediate' | 'advanced';
  hoursPerDay: number;
  category: string;
  icon: string;
}

const BLUEPRINTS: Blueprint[] = [
  {
    id: 'web-dev',
    goal: 'Full-Stack Web Development with React & Node.js',
    timeframe: '3 months',
    skillLevel: 'beginner',
    hoursPerDay: 2,
    category: 'Web Dev',
    icon: 'code',
  },
  {
    id: 'ai-ml',
    goal: 'Python Data Science & Machine Learning Foundations',
    timeframe: '3 months',
    skillLevel: 'beginner',
    hoursPerDay: 2,
    category: 'AI / Data',
    icon: 'psychology',
  },
  {
    id: 'system-design',
    goal: 'System Design & Scalable Cloud Architecture',
    timeframe: '1 month',
    skillLevel: 'intermediate',
    hoursPerDay: 1.5,
    category: 'Architecture',
    icon: 'schema',
  },
  {
    id: 'devops',
    goal: 'DevOps Essentials: Docker, Kubernetes & CI/CD Pipelines',
    timeframe: '1 month',
    skillLevel: 'intermediate',
    hoursPerDay: 1.5,
    category: 'DevOps',
    icon: 'cloud_sync',
  },
  {
    id: 'mobile',
    goal: 'Cross-Platform Mobile App Development with React Native',
    timeframe: '3 months',
    skillLevel: 'intermediate',
    hoursPerDay: 2,
    category: 'Mobile',
    icon: 'smartphone',
  },
  {
    id: 'dsa',
    goal: 'Data Structures & Algorithms Technical Interview Prep',
    timeframe: '1 month',
    skillLevel: 'intermediate',
    hoursPerDay: 2,
    category: 'Algorithms',
    icon: 'terminal',
  },
];

export default function IntakeForm() {
  const navigate = useNavigate();
  const { createRoadmap } = useRoadmapStore();

  const draft = useLocation().state?.meadow;
  const [goal, setGoal] = useState<string>(draft?.goal ?? '');
  const [targetTimeframe, setTargetTimeframe] = useState<string>(draft?.targetTimeframe ?? '1 month');
  const [skillLevel, setSkillLevel] = useState<string>(draft?.skillLevel ?? 'beginner');
  const [hoursPerDay, setHoursPerDay] = useState<number>(draft?.hoursPerDay ?? 1);
  const [selectedBlueprint, setSelectedBlueprint] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSelectBlueprint = (b: Blueprint) => {
    setSelectedBlueprint(b.id);
    setGoal(b.goal);
    setTargetTimeframe(b.timeframe);
    setSkillLevel(b.skillLevel);
    setHoursPerDay(b.hoursPerDay);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedGoal = goal.trim();
    if (!trimmedGoal || trimmedGoal.length < 3) {
      setError('Please provide a learning goal with at least 3 characters (not just spaces).');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const roadmap = await createRoadmap({
        goal: trimmedGoal,
        targetTimeframe,
        skillLevel,
        hoursPerDay,
      });
      navigate(`/roadmaps/${roadmap._id}/loading`);
    } catch (err) {
      setError((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Failed to create roadmap. Please try again.');
      setLoading(false);
    }
  };

  return <main className="planner">
    <Link to="/" className="back-link">← My learning</Link>
    <h1>New roadmap</h1>
    <div className="planner-layout">
      <form className="card-flat" onSubmit={handleSubmit}>
        <label>Learning goal
          <textarea className="input-field" required minLength={3} maxLength={100} value={goal}
            placeholder="What do you want to learn?" onChange={e=>{setGoal(e.target.value);setSelectedBlueprint(null);setError('')}}/>
        </label>
        <fieldset><legend>Current level</legend>
          {['beginner','intermediate','advanced'].map(level=>
            <button key={level} type="button" aria-pressed={level===skillLevel} onClick={()=>setSkillLevel(level)}>{level}</button>)}
        </fieldset>
        <fieldset><legend>Time to finish</legend>
          {timeframeOptions.map(t=><button type="button" key={t.value} aria-pressed={targetTimeframe===t.value} onClick={()=>setTargetTimeframe(t.value)}>{t.value}</button>)}
        </fieldset>
        <div className="pace">
          <label>Hours per day<input className="input-field" aria-label="Hours per day" type="number" min=".5" max="16" step=".5" required
            value={hoursPerDay || ''} onChange={e=>setHoursPerDay(Number(e.target.value))}/></label>
          <span aria-live="polite">{hoursPerDay>=.5 && hoursPerDay<=16 ? hoursPerDay*7 + ' hours per week at this pace' : 'Choose between 0.5 and 16 hours.'}</span>
        </div>
        {error && <p role="alert">{error}</p>}
        <button className="btn-primary" disabled={loading}>{loading ? 'Building your plan…' : 'Create roadmap →'}</button>
      </form>
      <aside><h2>Start from a template</h2>
        <p>Choose a plan to fill in the details. You can edit any choice.</p>
        {BLUEPRINTS.map(b=><button key={b.id} aria-pressed={selectedBlueprint===b.id} onClick={()=>{
          handleSelectBlueprint(b);setError('');
          document.querySelector('.planner form')?.scrollIntoView({block:'nearest'});
        }}><span className="material-symbols-outlined">{b.icon}</span>
          <span>{b.goal}<small>{b.timeframe} · {b.hoursPerDay} h/day · {b.skillLevel}</small></span>
          <span aria-hidden="true">{selectedBlueprint===b.id?'✓':'↗'}</span></button>)}
      </aside>
    </div>
  </main>;
}
