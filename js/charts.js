// Charts page (charts.html): summary tiles, weight chart with trend, weekly change, table.
// Charts are drawn with Chart.js (loaded from a CDN in charts.html as the global `Chart`).

import { listWeights } from './data.js';
import {
  requireUser, getUnit, toDisplay, fmtWeight, fmtChange, fmtDate, dayNumber, todayISO,
} from './common.js';
import { withAverages, linearTrend, weeklyChanges, weekStart } from './stats.js';

await requireUser();

const $ = id => document.getElementById(id);
const rangeButtons = document.querySelectorAll('[data-range]');

let range = localStorage.getItem('chartRange') || '90'; // days, or 'all'
let entries = []; // every entry, with `day` and 7-day `avg` added
let charts = [];

/** Reads a colour from css/style.css so charts follow light/dark mode. */
function color(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function oneDecimal(n) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

// ---------- Tiles ----------

function renderTiles(shown) {
  const latest = entries[entries.length - 1];
  $('latest').textContent = fmtWeight(latest.kg);
  $('latest-sub').textContent = fmtDate(latest.date);

  if (shown.length >= 2) {
    const first = shown[0];
    $('change').textContent = fmtChange(shown[shown.length - 1].avg - first.avg);
    $('change-sub').textContent = `since ${fmtDate(first.date, { day: 'numeric', month: 'short' })} (7-day avg)`;
  } else {
    $('change').textContent = '—';
    $('change-sub').textContent = 'needs 2 weigh-ins in this period';
  }

  const trend = linearTrend(shown.map(e => ({ x: e.day, y: e.kg })));
  const span = shown.length ? shown[shown.length - 1].day - shown[0].day : 0;
  if (trend && span >= 6) {
    $('rate').textContent = fmtChange(trend.slope * 7);
    $('rate-sub').textContent = 'per week';
  } else {
    $('rate').textContent = '—';
    $('rate-sub').textContent = 'needs a week of weigh-ins';
  }
}

// ---------- Weight chart ----------

/** Nicely spaced date ticks: Mondays for short ranges, 1st of the month for long ones. */
function dateTicks(min, max) {
  const span = max - min;
  const ticks = [];
  if (span <= 120) {
    const step = span <= 45 ? 7 : 14;
    let day = weekStart(min);
    if (day < min) day += 7;
    for (; day <= max; day += step) ticks.push({ value: day });
  } else {
    const step = span <= 200 ? 1 : span <= 400 ? 2 : span <= 800 ? 3 : span <= 1600 ? 6 : 12;
    const start = new Date(min * 86400000);
    for (let m = start.getUTCMonth() + 1; ; m += step) {
      const day = Date.UTC(start.getUTCFullYear(), m, 1) / 86400000;
      if (day > max) break;
      ticks.push({ value: day });
    }
  }
  return ticks;
}

function dateTickLabel(day, span) {
  if (span <= 120) return fmtDate(day, { day: 'numeric', month: 'short' });
  const month = new Date(day * 86400000).getUTCMonth();
  return fmtDate(day, month === 0 || span > 800
    ? { month: 'short', year: 'numeric' }
    : { month: 'short' });
}

// Draws a faint vertical line where the pointer is, to make the tooltip easy to follow.
const crosshair = {
  id: 'crosshair',
  beforeDatasetsDraw(chart) {
    const active = chart.tooltip?.getActiveElements() || [];
    if (!active.length) return;
    const { ctx, chartArea } = chart;
    ctx.save();
    ctx.strokeStyle = color('--axis');
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(active[0].element.x, chartArea.top);
    ctx.lineTo(active[0].element.x, chartArea.bottom);
    ctx.stroke();
    ctx.restore();
  },
};

function tooltipStyle() {
  return {
    backgroundColor: color('--surface'),
    titleColor: color('--text'),
    bodyColor: color('--text'),
    borderColor: color('--axis'),
    borderWidth: 1,
    padding: 10,
    usePointStyle: true,
    boxPadding: 4,
  };
}

function renderWeightChart(shown, from, today) {
  const hasData = shown.length > 0;
  $('weight-chart').parentElement.hidden = !hasData;
  $('weight-note').hidden = hasData;
  if (!hasData) return;

  const unit = getUnit();
  const min = from === -Infinity ? shown[0].day : from;
  const max = Math.max(today, shown[shown.length - 1].day);
  const trend = linearTrend(shown.map(e => ({ x: e.day, y: e.kg })));
  const dotSize = shown.length <= 60 ? 4 : shown.length <= 200 ? 3 : 2;

  charts.push(new Chart($('weight-chart'), {
    type: 'line',
    data: {
      datasets: [
        {
          label: 'Weigh-in',
          data: shown.map(e => ({ x: e.day, y: toDisplay(e.kg) })),
          showLine: false,
          pointRadius: dotSize,
          pointHoverRadius: dotSize + 2,
          pointBackgroundColor: color('--accent-soft'),
          pointBorderColor: color('--surface'),
          pointBorderWidth: dotSize > 2 ? 2 : 1,
        },
        {
          label: '7-day average',
          data: shown.map(e => ({ x: e.day, y: toDisplay(e.avg) })),
          borderColor: color('--accent'),
          backgroundColor: color('--accent'),
          borderWidth: 2,
          borderCapStyle: 'round',
          borderJoinStyle: 'round',
          tension: 0.3,
          pointRadius: 0,
          pointHoverRadius: 4,
        },
        {
          label: 'Trend line',
          data: trend ? shown.map(e => ({ x: e.day, y: toDisplay(trend.at(e.day)) })) : [],
          borderColor: color('--text-2'),
          borderWidth: 1.5,
          borderDash: [6, 4],
          pointRadius: 0,
          pointHoverRadius: 0,
        },
      ],
    },
    options: {
      maintainAspectRatio: false,
      animation: false,
      interaction: { mode: 'index', intersect: false },
      scales: {
        x: {
          type: 'linear',
          min,
          max,
          afterBuildTicks: axis => { axis.ticks = dateTicks(min, max); },
          ticks: { callback: day => dateTickLabel(day, max - min), maxRotation: 0 },
          grid: { display: false },
          border: { color: color('--axis') },
        },
        y: {
          grace: '5%',
          ticks: { callback: v => `${v.toLocaleString()} ${unit}`, maxTicksLimit: 6 },
          grid: { color: color('--grid') },
          border: { display: false },
        },
      },
      plugins: {
        legend: { display: false }, // the legend is plain HTML above the chart
        tooltip: {
          ...tooltipStyle(),
          filter: item => item.dataset.label !== 'Trend line',
          callbacks: {
            title: items => fmtDate(items[0].parsed.x,
              { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }),
            label: item => `${item.dataset.label}: ${oneDecimal(item.parsed.y)} ${unit}`,
          },
        },
      },
    },
    plugins: [crosshair],
  }));
}

// ---------- Week-by-week chart ----------

function renderWeekChart(from) {
  const weeks = weeklyChanges(entries).filter(w => w.week + 6 >= from);
  const hasData = weeks.length > 0;
  $('week-chart').parentElement.hidden = !hasData;
  $('week-note').hidden = hasData;
  if (!hasData) return;

  const unit = getUnit();
  const signed = v => (v > 0 ? '+' : v < 0 ? '−' : '') + oneDecimal(Math.abs(v));

  charts.push(new Chart($('week-chart'), {
    type: 'bar',
    data: {
      labels: weeks.map(w => fmtDate(w.week, { day: 'numeric', month: 'short' })),
      datasets: [{
        label: 'Change',
        data: weeks.map(w => toDisplay(w.change)),
        backgroundColor: color('--accent'),
        hoverBackgroundColor: color('--button'),
        borderRadius: 4,
        borderSkipped: 'start', // rounded at the bar's end, square at zero
        maxBarThickness: 24,
      }],
    },
    options: {
      maintainAspectRatio: false,
      animation: false,
      scales: {
        x: {
          grid: { display: false },
          border: { display: false },
          ticks: { maxRotation: 0, autoSkipPadding: 12 },
        },
        y: {
          ticks: { callback: v => `${signed(v)} ${unit}`, maxTicksLimit: 5 },
          grid: { color: ctx => (ctx.tick.value === 0 ? color('--axis') : color('--grid')) },
          border: { display: false },
        },
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          ...tooltipStyle(),
          displayColors: false,
          callbacks: {
            title: items => `Week of ${fmtDate(weeks[items[0].dataIndex].week,
              { day: 'numeric', month: 'long', year: 'numeric' })}`,
            label: (item) => {
              const w = weeks[item.dataIndex];
              const vs = w.previousWeek === w.week - 7
                ? 'the week before'
                : `week of ${fmtDate(w.previousWeek, { day: 'numeric', month: 'short' })}`;
              return [`${fmtChange(w.change)} vs ${vs}`, `Average: ${fmtWeight(w.avg)}`];
            },
          },
        },
      },
    },
  }));
}

// ---------- Table ----------

function renderTable(shown) {
  const body = $('table-body');
  body.replaceChildren();
  for (const e of [...shown].reverse()) {
    const row = body.insertRow();
    row.insertCell().textContent = fmtDate(e.date,
      { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    row.insertCell().textContent = fmtWeight(e.kg);
    row.insertCell().textContent = fmtWeight(e.avg);
  }
}

// ---------- Page ----------

function render() {
  charts.forEach(c => c.destroy());
  charts = [];
  rangeButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.range === range)));

  const empty = entries.length === 0;
  $('empty').hidden = !empty;
  $('content').hidden = empty;
  if (empty) return;

  const today = dayNumber(todayISO());
  const from = range === 'all' ? -Infinity : today - Number(range) + 1;
  const shown = entries.filter(e => e.day >= from);

  renderTiles(shown);
  renderWeightChart(shown, from, today);
  renderWeekChart(from);
  renderTable(shown);
}

rangeButtons.forEach(button => button.addEventListener('click', () => {
  range = button.dataset.range;
  localStorage.setItem('chartRange', range);
  render();
}));

// Redraw when the device switches between light and dark mode.
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', render);

if (!window.Chart) {
  $('content').innerHTML = '<p class="card chart-note">Couldn\'t load the chart library. Check your connection and refresh.</p>';
} else {
  Chart.defaults.font.family = 'system-ui, -apple-system, "Segoe UI", sans-serif';
  Chart.defaults.color = color('--text-2');
  try {
    entries = withAverages(await listWeights());
    render();
  } catch (err) {
    $('content').innerHTML = '';
    const p = document.createElement('p');
    p.className = 'card chart-note';
    p.textContent = `Couldn't load your weights: ${err.message}`;
    $('content').append(p);
  }
}
