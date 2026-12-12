import { useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Brand, Weave } from '../components/Brand';
import useAuthStore from '../store/authStore';
import { useTheme } from '../hooks/useTheme';

const plans = [
  { name: 'Photography', goal: 'Learn street photography', color: '#ff582e',
    steps: [['Work with natural light','Photograph one street corner in direct light and in shadow. Compare the details.'],['Frame a moving subject','Find a strong background and wait for a person to enter the frame.'],['Edit a photo story','Choose five shots that tell a story about the same place.']] },
  { name: 'Web development', goal: 'Build a portfolio with React', color: '#af9bff',
    steps: [['Set up your project','Create a React app with Vite and run it locally.'],['Design a project card','Build one reusable card with an image, title and project link.'],['Publish your portfolio','Deploy a production build and check the live site on your phone.']] },
  { name: 'Spanish', goal: 'Learn conversational Spanish', color: '#eac346',
    steps: [['Introduce yourself','Record a short greeting with your name and where you live.'],['Order at a café','Practise asking for a drink, the price and the bill.'],['Plan a day out','Invite someone to meet and agree on a place and time.']] },
];

export default function Landing() {
  useTheme();
  const signedIn = useAuthStore(s => s.isAuthenticated);
  const navigate = useNavigate();
  const [index, choose] = useState(0);
  const [step, expand] = useState(0);
  const [goal, setGoal] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const plan = plans[index];

  function start(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget);
    const meadow = { goal: goal.trim(), skillLevel: fields.get('level'),
      hoursPerDay: Number(fields.get('hours')), targetTimeframe: fields.get('duration') };
    navigate(signedIn ? '/new' : '/register', {state:{meadow}});
  }

  return <main className="landing">
    <nav><Brand /><a href="#guide">How it works</a>
      <Link className="btn-ghost" to={signedIn ? '/' : '/login'}>{signedIn ? 'Dashboard' : 'Sign in'} ↗</Link>
    </nav>
    <section className="hero">
      <div>
        <div className="kicker">Personal learning planner</div>
        <h1>Big goals.<br/><em>Small steps.</em></h1>
        <p>Tell us what you want to learn. Get a roadmap with daily tasks, resources and quizzes that fit your schedule.</p>
        <form onSubmit={start}>
          <input aria-label="Learning goal" ref={input} placeholder="What do you want to learn?" value={goal}
            onChange={e=>setGoal(e.target.value)} required maxLength={100} pattern={String.raw`\s*\S.{1,}\S\s*`} title="Enter at least three characters"/>
          <div className="choices">
            <select name="level" aria-label="Skill level">
              {['beginner','intermediate','advanced'].map(v=><option key={v} value={v}>{v[0].toUpperCase()+v.slice(1)}</option>)}
            </select>
            <select name="hours" aria-label="Daily study time">
              <option value=".5">30 min/day</option>
              {[1,2,3].map(n=><option key={n} value={n}>{n} h/day</option>)}
            </select>
            <select name="duration" aria-label="Duration" defaultValue="1 month">
              {['1 week','2 weeks','1 month','3 months','6 months'].map(t=><option key={t}>{t}</option>)}
            </select>
          </div>
          <button className="btn-primary">Build my roadmap <span>→</span></button>
        </form>
      </div>
      <div className="sample">
        <div className="cover" style={{background:plan.color}} key={index}>
          <Weave variant={index}/><span>Sample roadmap</span><span>0{index+1} / 03</span>
        </div>
        <div className="sample-body">
          <div className="subjects">{plans.map((p,i)=><button key={p.name} aria-pressed={index===i} onClick={()=>{choose(i);expand(0)}}>{p.name}</button>)}</div>
          <h2 aria-live="polite">{plan.goal}</h2>
          {plan.steps.map(([title,detail],i)=><button key={title} className="sample-step" aria-expanded={i===step} onClick={()=>expand(step===i?-1:i)}>
            <b>0{i+1}</b><span>{title}{step===i && <small>{detail}</small>}</span><span>{step===i?'−':'+'}</span>
          </button>)}
          <button className="use-goal" onClick={()=>{setGoal(plan.goal); input.current?.focus();input.current?.scrollIntoView({block:'center'})}}>Use this goal ↖</button>
        </div>
      </div>
    </section>
    <section id="guide">
      <h2>How it works</h2>
      <div>{[['Set your pace','Choose your experience level, daily study time and deadline.'],['Start a session','Open the next milestone, follow its resources and start a focus timer.'],['Check your progress','Test yourself with a quiz, review completed work and catch up after a missed day.']].map(([title,copy],i)=>
        <article key={title}><span className="kicker">0{i+1}</span><h3>{title}</h3><p>{copy}</p></article>)}</div>
      <button className="btn-ghost" onClick={()=>input.current?.focus()}>Back to planner ↑</button>
    </section>
  </main>;
}
