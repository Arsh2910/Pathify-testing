import { Link } from 'react-router-dom';

export function Brand() {
  return <Link to="/" className="gw-brand">
    <svg viewBox="0 0 40 40" width="34" aria-hidden="true">
      {[0, 45, 90, 135].map(a => <ellipse key={a} cx="20" cy="20" rx="8" ry="18" transform={'rotate('+a+' 20 20)'} fill="none" stroke="currentColor" strokeWidth="3" />)}
    </svg>GoalWeave
  </Link>;
}

// A continuous bundle of strands, shared by roadmap covers and the study workspace.
export function Weave({variant = 0}: {variant?: number}) {
  return <svg className="weave" viewBox="0 0 600 320" fill="none" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
    {Array.from({length: 70}, (_,i) => {
      const t = i/69;
      const y = Math.sin(t*Math.PI)*140;
      const path = [
        `M-20 ${345-i*2} C150 ${330-y*2.4} 180 ${-220+i*6} 320 ${165+i*2} S510 ${350-y*3.5} 635 ${30+i*2}`,
        `M-20 ${15+i*3} C230 ${-50+y*3.8} 270 ${375-i*6} 350 ${215-y} S550 ${50+i*6} 640 ${250-i*2}`,
        `M-30 ${280-i*4} C160 ${360-y*3} 205 ${300+i*3} 300 ${150-y} S440 ${410-i*5} 640 ${110+i*2}`
      ];
      return <path key={i} d={path[variant]} stroke="currentColor" strokeWidth="1.4"/>;
    })}
  </svg>;
}
