import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import useRoadmapStore from '../store/roadmapStore';
import useAuthStore from '../store/authStore';
import StudyOverview from '../components/StudyOverview';
import { toast } from '../store/toastStore';

import type { Roadmap } from '../store/roadmapStore';

type RoadmapStatus = Roadmap['status'];



export default function Dashboard() {
  const { roadmaps, fetchRoadmaps, loading, error, deleteRoadmap, abandonRoadmap } = useRoadmapStore();
  const { user, isAuthenticated } = useAuthStore();


  const pinKey = 'goalweave:priority:' + user?._id;
  const [pin, setPin] = useState(() => localStorage.getItem(pinKey));
  const active = roadmaps.filter(r => r.status === 'active');
  const focus = active.find(r => r._id === pin) || active.sort((a, b) =>
    Date.parse(b.updatedAt || b.createdAt || '1970') - Date.parse(a.updatedAt || a.createdAt || '1970'))[0];
  function togglePin(id: string) {
    if (pin === id) localStorage.removeItem(pinKey);
    else localStorage.setItem(pinKey, id);
    setPin(pin === id ? null : id);
  }

  // Search, filter, and sort state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | RoadmapStatus>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'title'>('newest');

  // Confirmation modal state
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    type: 'delete' | 'abandon';
    roadmap: Roadmap | null;
  }>({
    isOpen: false,
    type: 'delete',
    roadmap: null,
  });

  useEffect(() => {
    if (isAuthenticated) {
      fetchRoadmaps();
    }
  }, [isAuthenticated, fetchRoadmaps]);

  // Compute status counts
  const counts = useMemo(() => {
    const res = { all: roadmaps.length, active: 0, completed: 0, abandoned: 0, generating: 0 };
    roadmaps.forEach((r) => {
      if (r.status in res) {
        res[r.status as keyof typeof res]++;
      }
    });
    return res;
  }, [roadmaps]);

  // Filter and sort roadmaps
  const filteredRoadmaps = useMemo(() => {
    return roadmaps
      .filter((r) => {
        const matchesStatus = statusFilter === 'all' || r.status === statusFilter;
        const matchesSearch =
          r.goal.toLowerCase().includes(searchQuery.toLowerCase().trim()) ||
          (r.skillLevel && r.skillLevel.toLowerCase().includes(searchQuery.toLowerCase().trim()));
        return matchesStatus && matchesSearch;
      })
      .sort((a, b) => {
        if (sortBy === 'title') return a.goal.localeCompare(b.goal);
        if (sortBy === 'oldest') {
          return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
        }
        // newest (default)
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      });
  }, [roadmaps, statusFilter, searchQuery, sortBy]);

  const handleConfirmAction = async () => {
    if (!confirmModal.roadmap) return;
    const { type, roadmap } = confirmModal;
    try {
      if (type === 'delete') {
        await deleteRoadmap(roadmap._id);
        toast.success(`"${roadmap.goal}" deleted.`);
      } else if (type === 'abandon') {
        await abandonRoadmap(roadmap._id);
        toast.info(`"${roadmap.goal}" marked as abandoned.`);
      }
    } catch (err) {
      toast.error((err as { response?: { data?: { message?: string } } }).response?.data?.message || `Failed to ${type} roadmap`);
    } finally {
      setConfirmModal({ isOpen: false, type: 'delete', roadmap: null });
    }
  };

  return (
    <main className="page-bg min-h-screen dashboard-shell">
      <header className="study-heading">
        <div><span className="kicker">{new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</span>
          <h1>{user?.name ? 'Welcome back, ' + user.name.split(' ')[0] : 'My learning'}</h1></div>
        <Link to="/new" className="btn-primary">＋ New roadmap</Link>
      </header>
      {!loading && !error && roadmaps.length > 0 &&
        <StudyOverview key={user?._id + ':' + roadmaps.length} focus={focus} pinned={!!focus && focus._id === pin} />}
      {roadmaps.length > 0 && <><section className="dashboard-toolbar flex flex-wrap items-center justify-between gap-3">
        <h2>Your roadmaps</h2>
        <div className="relative flex-1 max-w-md">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" style={{ fontSize: '20px' }}>
            search
          </span>
          <input
            type="text"
            className="input-field pl-11 pr-9"
            style={{ paddingLeft: '2.75rem', paddingRight: '2.25rem' }}
            aria-label="Search roadmaps" placeholder="Search by goal or skill"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              aria-label="Clear search" onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            >
              <span className="material-symbols-outlined" style={{ fontSize: '18px' }}>close</span>
            </button>
          )}
        </div>
      </section>

      {/* Status Filter Tabs & Sorter */}
      <section className="filters mb-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'active', 'completed', 'abandoned', ...(counts.generating ? ['generating' as const] : [])] as const).map((st) => (
            <button
              key={st} aria-pressed={st === statusFilter}
              onClick={() => setStatusFilter(st)}
              className="px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer flex items-center gap-1.5"
              style={{
                fontFamily: 'Hanken Grotesk, sans-serif',
                background: statusFilter === st ? 'var(--th-primary-container)' : 'var(--th-surface-container)',
                color: statusFilter === st ? 'var(--th-on-primary)' : 'var(--th-on-surface-variant)',
                border: '1px solid var(--th-outline-variant)',
              }}
            >
              <span>{st}</span>
              <span
                className="px-1.5 py-0.2 rounded-full text-[10px]"
                style={{
                  background: statusFilter === st ? 'rgba(255,255,255,0.25)' : 'var(--th-surface-container-high)',
                }}
              >
                {counts[st]}
              </span>
            </button>
          ))}
        </div>

        {/* Sort Select */}
        <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--th-on-surface-variant)', fontFamily: 'Hanken Grotesk' }}>
          <span>Sort by:</span>
          <select
            aria-label="Sort roadmaps" value={sortBy}
            onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
            className="px-2.5 py-1 rounded-md text-xs cursor-pointer"
            style={{
              background: 'var(--th-surface-container)',
              color: 'var(--th-on-surface)',
              border: '1px solid var(--th-outline-variant)',
            }}
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="title">Goal Title (A-Z)</option>
          </select>
        </div>
      </section>

      </>}
      {/* Roadmaps Grid */}
      <section>
        {loading && (
          <div className="flex items-center justify-center py-20 gap-3">
            <span className="material-symbols-outlined animate-spin-glow" style={{ color: 'var(--th-primary-container)', fontSize: '24px' }}>refresh</span>
            <span style={{ fontFamily: 'Hanken Grotesk', color: 'var(--th-muted)' }}>Loading your roadmaps…</span>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl mb-6" style={{ background: 'color-mix(in srgb, var(--th-error-container) 40%, transparent)', border: '1px solid color-mix(in srgb, var(--th-error) 25%, transparent)' }}>
            <p style={{ fontFamily: 'Hanken Grotesk', fontSize: '14px', color: 'var(--th-on-error-container)' }}>{error}</p><button className="btn-ghost" onClick={fetchRoadmaps}>Retry</button>
          </div>
        )}

        {!loading && !error && filteredRoadmaps.length === 0 && (
          <div
            className="flex flex-col items-center justify-center py-16 rounded-xl"
            style={{ border: '2px dashed var(--th-outline-variant)', background: 'var(--th-surface-container-low)' }}
          >
            <span className="material-symbols-outlined" style={{ color: 'var(--th-outline-variant)', fontSize: '48px', marginBottom: '16px' }}>
              {searchQuery || statusFilter !== 'all' ? 'search_off' : 'map'}
            </span>
            <p style={{ fontFamily: 'Manrope, sans-serif', fontWeight: 600, fontSize: '18px', color: 'var(--th-on-surface-variant)', marginBottom: '8px' }}>
              {searchQuery || statusFilter !== 'all' ? 'No matching roadmaps found' : 'No roadmaps yet'}
            </p>
            <p style={{ fontFamily: 'Hanken Grotesk', fontSize: '14px', color: 'var(--th-muted)', marginBottom: '24px' }}>
              {searchQuery || statusFilter !== 'all' ? 'Try adjusting your search query or status filter.' : 'Choose a template or start with your own goal.'}
            </p>
            {searchQuery || statusFilter !== 'all' ? (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                }}
                className="btn-ghost"
              >
                Reset Filters
              </button>
            ) : (
              <Link to="/new" className="btn-primary">
                <span className="material-symbols-outlined icon-fill" style={{ fontSize: '18px' }}>add</span>
                Create Roadmap
              </Link>
            )}
          </div>
        )}

        {!loading && !error && filteredRoadmaps.length > 0 && (
          <div className="roadmap-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {filteredRoadmaps.map(r => (
              <article key={r._id} className="card-flat trail">
                <div className="trail-top">
                  <span className={'state ' + r.status}>{r.status}</span>
                  {r.status === 'active' && <>
                    <button aria-label={'Pin ' + r.goal} title={pin === r._id ? 'Unpin' : 'Pin as priority'} aria-pressed={pin === r._id} onClick={() => togglePin(r._id)}>
                      <span className="material-symbols-outlined">push_pin</span>
                    </button>
                    <button aria-label={'Abandon ' + r.goal} title="Abandon" onClick={() => setConfirmModal({isOpen:true,type:'abandon',roadmap:r})}><span className="material-symbols-outlined">pause_circle</span></button>
                  </>}
                  <button aria-label={'Delete ' + r.goal} title="Delete" onClick={() => setConfirmModal({isOpen:true,type:'delete',roadmap:r})}><span className="material-symbols-outlined">delete</span></button>
                </div>
                <h3>{r.goal}</h3>
                <p>{[r.skillLevel, r.targetTimeframe, r.hoursPerDay && r.hoursPerDay + 'h/day'].filter(Boolean).join(' · ')}</p>
                <Link to={'/roadmaps/' + r._id + (r.status === 'generating' ? '/loading' : '')}>
                  {r.status === 'generating' ? 'Check generation' : r.status === 'active' ? 'Open roadmap' : 'Review roadmap'} →
                </Link>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Styled Confirmation Modal */}
      {confirmModal.isOpen && confirmModal.roadmap && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/50 backdrop-blur-xs animate-fade-in">
          <div
            className="w-full max-w-sm p-6 rounded-2xl shadow-2xl"
            style={{
              background: 'var(--th-surface-container)',
              border: '1px solid var(--th-outline-variant)',
            }}
          >
            <div className="flex items-center gap-3 mb-4">
              <span
                className="material-symbols-outlined"
                style={{
                  fontSize: '28px',
                  color: confirmModal.type === 'delete' ? 'var(--th-error)' : 'var(--th-primary-container)',
                }}
              >
                {confirmModal.type === 'delete' ? 'delete_forever' : 'pause_circle'}
              </span>
              <h3 style={{ fontFamily: 'Manrope, sans-serif', fontWeight: 700, fontSize: '18px', color: 'var(--th-on-surface)' }}>
                {confirmModal.type === 'delete' ? 'Delete Roadmap?' : 'Abandon Roadmap?'}
              </h3>
            </div>
            <p
              className="text-sm mb-6"
              style={{ fontFamily: 'Hanken Grotesk', color: 'var(--th-on-surface-variant)' }}
            >
              {confirmModal.type === 'delete'
                ? `Are you sure you want to permanently delete "${confirmModal.roadmap.goal}"? This action cannot be undone.`
                : `Are you sure you want to mark "${confirmModal.roadmap.goal}" as abandoned? You can still view it in the abandoned filter.`}
            </p>
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setConfirmModal({ isOpen: false, type: 'delete', roadmap: null })}
                className="btn-ghost py-2 px-4 text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                className="py-2 px-4 rounded-lg text-sm font-semibold transition-all cursor-pointer"
                style={{
                  background: confirmModal.type === 'delete' ? 'var(--th-error)' : 'var(--th-primary-container)',
                  color: confirmModal.type === 'delete' ? 'var(--th-on-error)' : 'var(--th-on-primary)',
                }}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
