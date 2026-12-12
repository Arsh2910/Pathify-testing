import { Weave } from '../components/Brand';
import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useRoadmapPolling } from '../hooks/useRoadmapPolling';
import type { Roadmap } from '../store/roadmapStore';
import useRoadmapStore from '../store/roadmapStore';

const loadingMessages = ['Organising your study schedule', 'Planning milestones and practice tasks', 'Finding learning resources'];

export default function LoadingScreen() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentRoadmap } = useRoadmapStore();
  const [errorState, setErrorState] = useState<string | null>(null);

  useRoadmapPolling(
    id!,
    (roadmap: Roadmap) => {
      if (roadmap.status === 'active' || roadmap.status === 'completed') {
        navigate(`/roadmaps/${id}`, { replace: true });
      } else if (roadmap.status === 'abandoned') {
        setErrorState('Roadmap generation could not be completed. The AI service timed out or was overloaded.');
      }
    },
    (errMsg: string) => {
      setErrorState(errMsg);
    }
  );

  const isFailed = errorState || currentRoadmap?.status === 'abandoned';

  return (
    <div className="page-bg min-h-screen flex items-center justify-center px-4 pt-16 pb-12">
      <div className="flex flex-col items-center max-w-lg w-full animate-fade-in">

        {isFailed ? (
          /* Explicit, Graceful Error State */
          <div
            className="w-full card-flat p-8 text-center flex flex-col items-center"
            style={{
              borderColor: 'color-mix(in srgb, var(--th-error) 40%, transparent)',
              background: 'color-mix(in srgb, var(--th-error) 4%, var(--th-surface-container-low))',
            }}
          >
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center mb-5"
              style={{
                background: 'color-mix(in srgb, var(--th-error) 15%, transparent)',
                border: '2px solid color-mix(in srgb, var(--th-error) 30%, transparent)',
              }}
            >
              <span className="material-symbols-outlined" style={{ color: 'var(--th-error)', fontSize: '32px' }}>
                sync_problem
              </span>
            </div>

            <h1
              style={{
                fontFamily: 'Manrope, sans-serif',
                fontWeight: 700,
                fontSize: '22px',
                color: 'var(--th-on-surface)',
                marginBottom: '10px',
              }}
            >
              Roadmap Creation Paused
            </h1>

            <p
              style={{
                fontFamily: 'Hanken Grotesk',
                fontSize: '14px',
                color: 'var(--th-on-surface-variant)',
                lineHeight: '22px',
                marginBottom: '24px',
              }}
            >
              {errorState || 'Our AI engine was unable to synthesize milestones for this specific topic right now. This usually happens during peak load or network hiccups.'}
            </p>

            <div className="flex flex-col sm:flex-row gap-3 w-full justify-center">
              <button
                type="button"
                onClick={() => navigate('/new')}
                className="btn-primary py-2.5 px-6 text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">refresh</span>
                Create with New Prompt
              </button>
              <Link
                to="/"
                className="btn-ghost py-2.5 px-6 text-sm flex items-center justify-center gap-2"
              >
                Return to Dashboard
              </Link>
            </div>
          </div>
        ) : (
          /* Active Loading State */
          <>
            <div className="generating-art"><Weave /></div>
            <h1
              style={{
                fontFamily: 'Manrope, sans-serif',
                fontWeight: 700,
                fontSize: 'clamp(22px, 4vw, 30px)',
                color: 'var(--th-on-surface)',
                letterSpacing: '-0.02em',
                textAlign: 'center',
                marginBottom: '10px',
              }}
            >
              Weaving your learning roadmap…
            </h1>
            <p
              style={{
                fontFamily: 'Hanken Grotesk',
                fontSize: '15px',
                color: 'var(--th-on-surface-variant)',
                textAlign: 'center',
                marginBottom: '28px',
              }}
            >
              We’re breaking your goal into milestones that fit your schedule.
            </p>


            <div className="card-flat w-full" style={{ padding: '1.5rem' }}>
              <div className="flex flex-col gap-4">
                {loadingMessages.map((msg, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3"
                    style={{ animation: `fade-in 0.5s ease-out ${i * 0.35}s both` }}
                  >
                    <div
                      className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0"
                      style={{
                        background: 'color-mix(in srgb, var(--th-primary-container) 12%, transparent)',
                        border: '1px solid color-mix(in srgb, var(--th-primary-container) 30%, transparent)',
                        animation: `dot-pulse 2s ease-in-out ${i * 0.3}s infinite`,
                      }}
                    >
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ background: 'var(--th-primary-container)', opacity: 0.8 }}
                      />
                    </div>
                    <span
                      style={{
                        fontFamily: 'Hanken Grotesk',
                        fontSize: '13px',
                        color: 'var(--th-on-surface-variant)',
                      }}
                    >
                      {msg}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
