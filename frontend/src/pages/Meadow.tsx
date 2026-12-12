import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import './Meadow.css';

const examples = [
  'Learn conversational Spanish',
  'Build a REST API with Node.js',
  'Prepare for a coding interview',
  'Learn portrait photography',
];

export default function Meadow() {
  const signedIn = useAuthStore(s => s.isAuthenticated);
  const navigate = useNavigate();
  const [goal, setGoal] = useState('');
  const [explore, setExplore] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);

  function showInfo(samples: boolean) {
    setExplore(samples);
    dialog.current?.showModal();
  }

  function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const meadow = {
      goal: goal.trim(),
      skillLevel: fields.get('level'),
      hoursPerDay: Number(fields.get('hours')),
      targetTimeframe: fields.get('duration'),
    };
    navigate(signedIn ? '/new' : '/register', { state: { meadow } });
  }

  return (
    <main className="meadow">
      <nav aria-label="Main">
        <Link className="woven" to="/">
          <svg viewBox="0 0 48 30" width="44" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true">
            <path d="M10 7Q16 1 22 7L36 20C44 26 51 13 42 9Q38 7 34 11L22 23Q16 29 10 23" />
            <path d="M38 7Q32 1 26 7L12 20C4 26 -3 13 6 9Q10 7 14 11L26 23Q32 29 38 23" />
          </svg>
          GoalWeave
        </Link>
        <div className="meadow-links">
          <button onClick={() => showInfo(false)}>How it works</button>
          <button onClick={() => showInfo(true)}>Explore roadmaps</button>
        </div>
        <Link className="meadow-action" to={signedIn ? '/' : '/login'}>
          {signedIn ? 'Dashboard' : 'Sign in'} <span aria-hidden="true">↗</span>
        </Link>
      </nav>
      <h1>What will you <em>learn next?</em></h1>
      <form onSubmit={start}>
        <div className="meadow-goal">
          <input ref={input} aria-label="Learning goal" placeholder={examples[0]}
            value={goal} onChange={e => setGoal(e.target.value)} required maxLength={100}
            pattern={String.raw`\s*\S.{1,}\S\s*`} title="Enter a goal of at least three characters" />
          <button className="meadow-action">Build my roadmap <span aria-hidden="true">→</span></button>
        </div>
        <div className="meadow-options">
          <select aria-label="Skill level" name="level">
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>·
          <select aria-label="Daily study time" name="hours">
            <option value="0.5">30 min a day</option>
            <option value="1">1 hour a day</option>
            <option value="2">2 hours a day</option>
            <option value="3">3 hours a day</option>
          </select>·
          <select aria-label="Duration" name="duration" defaultValue="1 month">
            {['1 week','2 weeks','1 month','3 months','6 months'].map(t => <option key={t}>{t}</option>)}
          </select>
        </div>
      </form>
      <dialog ref={dialog} aria-labelledby="meadow-title">
        <button aria-label="Close" onClick={() => dialog.current?.close()}>×</button>
        <h2 id="meadow-title">{explore ? 'Choose a starting goal' : 'How it works'}</h2>
        {explore ? examples.map(example => (
          <button key={example} onClick={() => {
            setGoal(example);
            dialog.current?.close();
            input.current?.focus();
          }}>{example} →</button>
        )) : <ol>
          <li>Describe what you want to learn.</li>
          <li>Choose your level, daily study time and deadline.</li>
          <li>{signedIn ? 'Review' : 'Sign in to review'} your choices and generate your roadmap.</li>
          <li>Follow each milestone and track your progress on the dashboard.</li>
        </ol>}
      </dialog>
    </main>
  );
}
