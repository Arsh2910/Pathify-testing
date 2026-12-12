import type { Phase, Roadmap } from '../store/roadmapStore';

// Use calendar days so a daylight-saving change doesn't move a study date.
export function dayNumber(date: Date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}

export function studyPlan(map: Roadmap, phases: Phase[], now = new Date()) {
  const start = new Date(map.createdAt || '');
  const period = /^(\d+) (week|month)s?$/i.exec(map.targetTimeframe);
  if (!period || !Number.isFinite(start.getTime())) return null;
  const deadline = new Date(start);
  const length = Number(period[1]);
  if (period[2].toLowerCase() === 'week') deadline.setDate(start.getDate() + length * 7);
  else {
    deadline.setMonth(start.getMonth() + length + 1, 0);
    deadline.setDate(Math.min(start.getDate(), deadline.getDate()));
  }
  const tasks = phases.flatMap(p => p.milestones);
  const today = dayNumber(now);
  const span = dayNumber(deadline) - dayNumber(start);
  const pending = tasks.map((task, index) => ({
    task, due: dayNumber(start) + Math.ceil((index + 1) * span / tasks.length),
  })).filter(row => !row.task.isCompleted);
  const missed = pending.filter(row => row.due < today).length;
  const days = Math.max(1, dayNumber(deadline) - today + 1);
  const expired = today > dayNumber(deadline);
  const sessions = expired ? pending.length : days;
  const schedule = pending.map(({task, due}, i) => {
    const offset = missed ? Math.floor(i * sessions / pending.length) : due - today;
    const date = new Date(now);
    date.setDate(now.getDate() + offset);
    return { task, date };
  });
  return { deadline, missed, schedule, expired };
}
