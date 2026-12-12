import type { Roadmap, Phase } from '../store/roadmapStore';
import { toast } from '../store/toastStore';
import { studyPlan } from './plan';

export function dailyReminder(time: string, target: number) {
  const now = new Date();
  const start = new Date(now);
  start.setHours(Number(time.slice(0, 2)), Number(time.slice(3)), 0, 0);
  if (start <= now) start.setDate(start.getDate() + 1);
  const stamp = now.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const local = new Date(start.getTime() - start.getTimezoneOffset() * 60000)
    .toISOString().replace(/[-:]/g, '').slice(0, 15);
  const lines = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//GoalWeave//Daily study//EN',
    'BEGIN:VEVENT','UID:study-' + crypto.randomUUID() + '@goalweave.app','DTSTAMP:' + stamp,
    'DTSTART:' + local,'DURATION:PT15M','RRULE:FREQ=DAILY',
    'SUMMARY:GoalWeave - Study time','DESCRIPTION:Daily milestone target - ' + target,
    'BEGIN:VALARM','TRIGGER:PT0S','ACTION:DISPLAY','DESCRIPTION:Time to study',
    'END:VALARM','END:VEVENT','END:VCALENDAR',''];
  downloadCalendar(lines.join('\r\n'), 'goalweave-daily.ics');
}

/**
 * Generates and downloads an RFC 5545 compliant .ics calendar file
 * containing scheduled milestone sessions for a roadmap.
 */
export function exportRoadmapToCalendar(roadmap: Roadmap, phases: Phase[]) {
  const allMilestones = phases.flatMap((phase) =>
    phase.milestones.map((m) => ({
      ...m,
      phaseTitle: phase.title,
    }))
  );

  const plan = studyPlan(roadmap, phases);
  const pending = allMilestones.filter(m => !m.isCompleted);
  if (pending.length === 0) {
    toast.warning('This roadmap does not have any milestones to export yet.');
    return;
  }

  const now = new Date();
  const formatICSDate = (date: Date) => {
    return date.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  };

  const escapeICS = (str: string) => {
    return str
      .replace(/\\/g, '\\\\')
      .replace(/;/g, '\\;')
      .replace(/,/g, '\\,')
      .replace(/\n/g, '\\n');
  };

  const events: string[] = [];

  let previousEnd = now.getTime();
  pending.forEach((m, idx) => {
    const eventDate = new Date(plan?.schedule[idx]?.date ?? now);
    if (!plan) eventDate.setDate(now.getDate() + 1 + idx);
    eventDate.setHours(9, 0, 0, 0);
    eventDate.setTime(Math.max(eventDate.getTime(), previousEnd));

    const endDate = new Date(eventDate);
    const durationHours = Math.max(0.5, Math.min(3, roadmap.hoursPerDay || 1));
    previousEnd = endDate.setTime(eventDate.getTime() + durationHours * 3600000);

    const description = `Milestone: ${m.title}\nPhase: ${m.phaseTitle}\nMicro First Step: ${m.microFirstStep}\nGoal: ${roadmap.goal}\n\nTimebox: ${m.suggestedTimeBox}`;

    events.push(
      [
        'BEGIN:VEVENT',
        `UID:goalweave-${m._id}-${Date.now()}@goalweave.app`,
        `DTSTAMP:${formatICSDate(now)}`,
        `DTSTART:${formatICSDate(eventDate)}`,
        `DTEND:${formatICSDate(endDate)}`,
        `SUMMARY:${escapeICS(`[GoalWeave] ${m.title}`)}`,
        `DESCRIPTION:${escapeICS(description)}`,
        'STATUS:CONFIRMED',
        'BEGIN:VALARM',
        'TRIGGER:-PT15M',
        'ACTION:DISPLAY',
        `DESCRIPTION:Reminder: Time to work on ${escapeICS(m.title)}`,
        'END:VALARM',
        'END:VEVENT',
      ].join('\r\n')
    );
  });

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GoalWeave//Learning Roadmap Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeICS(`GoalWeave: ${roadmap.goal}`)}`,
    ...events,
    'END:VCALENDAR',
  ].join('\r\n');

  downloadCalendar(icsContent, roadmap.goal.slice(0, 30).replace(/[^a-zA-Z0-9_-]/g, '_') + '_schedule.ics');
}

function downloadCalendar(icsContent: string, filename: string) {
  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  toast.success('Calendar export (.ics) created successfully!');
}
