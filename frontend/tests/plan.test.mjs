import test from 'node:test';
import assert from 'node:assert/strict';
import { studyPlan } from '../src/utils/plan.ts';

const map = { createdAt: '2026-01-01T12:00:00', targetTimeframe: '1 week' };
const phases = [{ milestones: [true,false,false,false].map((isCompleted,i) => ({ isCompleted, title: String(i) })) }];
test('catch-up preserves order and excludes completed work', () => {
  const plan = studyPlan(map, phases, new Date(2026,0,7));
  assert.equal(plan.missed,1);
  assert.deepEqual(plan.schedule.map(s => [s.task.title, s.date.getDate()]), [['1',7],['2',7],['3',8]]);
});
test('expired plans resume today, one milestone a day', () => {
  const plan = studyPlan(map, phases, new Date(2026,0,15));
  assert.deepEqual(plan.schedule.map(s => s.date.getDate()),[15,16,17]);
});
test('month ends are clamped and unsupported durations have no guessed deadline', () => {
  const plan = studyPlan({createdAt:'2026-01-31T12:00:00',targetTimeframe:'1 month'}, phases);
  assert.equal(plan.deadline.getDate(),28);
  assert.equal(studyPlan({...map,targetTimeframe:'self paced'},phases),null);
});
