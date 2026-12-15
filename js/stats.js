// Pure maths for the charts page. No DOM here, so it can be tested with `npm test`.
// Entries are { date: 'YYYY-MM-DD', kg } sorted oldest first.

import { dayNumber } from './common.js';

/**
 * Adds `day` (day number) and `avg` (average of all weigh-ins in the `windowDays`
 * days ending on that date) to every entry.
 */
export function withAverages(entries, windowDays = 7) {
  const result = [];
  let start = 0;
  let sum = 0;
  const days = entries.map(e => dayNumber(e.date));
  for (let i = 0; i < entries.length; i++) {
    sum += entries[i].kg;
    while (days[start] <= days[i] - windowDays) {
      sum -= entries[start].kg;
      start++;
    }
    result.push({ ...entries[i], day: days[i], avg: sum / (i - start + 1) });
  }
  return result;
}

/**
 * Straight line of best fit (least squares) through points [{ x, y }].
 * Returns { slope, at(x) } or null when there aren't enough points.
 */
export function linearTrend(points) {
  if (points.length < 2) return null;
  const n = points.length;
  const meanX = points.reduce((s, p) => s + p.x, 0) / n;
  const meanY = points.reduce((s, p) => s + p.y, 0) / n;
  let sxx = 0;
  let sxy = 0;
  for (const p of points) {
    sxx += (p.x - meanX) ** 2;
    sxy += (p.x - meanX) * (p.y - meanY);
  }
  if (sxx === 0) return null;
  const slope = sxy / sxx;
  const intercept = meanY - slope * meanX;
  return { slope, at: x => intercept + slope * x };
}

/** Day number of the Monday that starts the week containing `day`. */
export function weekStart(day) {
  const weekday = new Date(day * 86400000).getUTCDay(); // 0 = Sunday
  return day - ((weekday + 6) % 7);
}

/** Average weight per week (Monday–Sunday), only for weeks that have weigh-ins. */
export function weeklyAverages(entries) {
  const weeks = new Map();
  for (const e of entries) {
    const week = weekStart(dayNumber(e.date));
    const w = weeks.get(week) || { week, total: 0, count: 0 };
    w.total += e.kg;
    w.count += 1;
    weeks.set(week, w);
  }
  return [...weeks.values()]
    .sort((a, b) => a.week - b.week)
    .map(w => ({ week: w.week, avg: w.total / w.count, count: w.count }));
}

/** For each week after the first: its average and the change from the previous week with data. */
export function weeklyChanges(entries) {
  const weeks = weeklyAverages(entries);
  return weeks.slice(1).map((w, i) => ({
    ...w,
    change: w.avg - weeks[i].avg,
    previousWeek: weeks[i].week,
  }));
}
