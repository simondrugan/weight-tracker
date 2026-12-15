// Run with: npm test   (needs Node.js 18+, nothing to install)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withAverages, linearTrend, weekStart, weeklyChanges } from '../js/stats.js';
import { dayNumber, isoFromDay } from '../js/common.js';

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`);

test('7-day average only includes the last 7 days', () => {
  const result = withAverages([
    { date: '2026-01-01', kg: 90 },
    { date: '2026-01-02', kg: 88 },
    { date: '2026-01-08', kg: 86 }, // 1 Jan is now 7 days back, so it drops out
  ]);
  close(result[0].avg, 90);
  close(result[1].avg, 89);
  close(result[2].avg, 87);
});

test('trend line slope is per day', () => {
  const trend = linearTrend([{ x: 0, y: 80 }, { x: 7, y: 79.3 }, { x: 14, y: 78.6 }]);
  close(trend.slope * 7, -0.7);
  close(trend.at(7), 79.3);
});

test('trend needs at least two different days', () => {
  assert.equal(linearTrend([{ x: 1, y: 80 }]), null);
  assert.equal(linearTrend([{ x: 1, y: 80 }, { x: 1, y: 81 }]), null);
});

test('weeks start on Monday', () => {
  // 2026-12-15 is a Tuesday; its week starts Monday 2026-12-14.
  assert.equal(isoFromDay(weekStart(dayNumber('2026-12-15'))), '2026-12-14');
  assert.equal(isoFromDay(weekStart(dayNumber('2026-12-14'))), '2026-12-14');
  assert.equal(isoFromDay(weekStart(dayNumber('2026-12-20'))), '2026-12-14'); // Sunday
});

test('weekly changes compare weekly averages', () => {
  const changes = weeklyChanges([
    { date: '2026-12-07', kg: 81 },
    { date: '2026-12-09', kg: 80 }, // week of 7 Dec averages 80.5
    { date: '2026-12-15', kg: 80 }, // week of 14 Dec averages 80
  ]);
  assert.equal(changes.length, 1);
  close(changes[0].change, -0.5);
  assert.equal(isoFromDay(changes[0].previousWeek), '2026-12-07');
});
