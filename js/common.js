// Helpers shared by every page: sign-in guard, units, dates and number formatting.

import { DEMO, getUser, signOut, addSampleData } from './data.js';

// ---------- Page setup ----------

/**
 * Call at the top of every signed-in page. Sends the visitor to the sign-in page
 * if they aren't signed in, wires up the header and returns the user.
 */
export async function requireUser() {
  const user = await getUser();
  if (!user) {
    location.replace('index.html');
    return new Promise(() => {}); // stop the page script here while the browser navigates
  }
  document.getElementById('sign-out')?.addEventListener('click', async () => {
    await signOut();
    location.replace('index.html');
  });
  showDemoBanner(true);
  document.body.removeAttribute('data-auth');
  return user;
}

/** In demo mode, shows a notice at the top of the page. */
export function showDemoBanner(withSampleButton = false) {
  if (!DEMO) return;
  const banner = document.createElement('div');
  banner.className = 'demo-banner';
  banner.innerHTML = '<span><strong>Demo mode.</strong> Data is saved only in this browser. ' +
    'Add your Supabase details to <code>js/config.js</code> to go live.</span>';
  if (withSampleButton) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'Fill with sample data';
    btn.addEventListener('click', () => {
      if (confirm('Replace demo data with ~6 months of sample weights?')) {
        addSampleData();
        location.reload();
      }
    });
    banner.append(btn);
  }
  document.body.prepend(banner);
}

// ---------- Units ----------

const LB_PER_KG = 2.2046226218;

/** The unit the user chose on this device: 'kg' (default) or 'lb'. */
export function getUnit() {
  return localStorage.getItem('unit') === 'lb' ? 'lb' : 'kg';
}

export function setUnit(unit) {
  localStorage.setItem('unit', unit);
}

/** kg → number in the user's unit. Works for weights and for differences. */
export function toDisplay(kg) {
  return getUnit() === 'lb' ? kg * LB_PER_KG : kg;
}

/** number in the user's unit → kg. */
export function fromDisplay(value) {
  return getUnit() === 'lb' ? value / LB_PER_KG : value;
}

function oneDecimal(n) {
  return n.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** 80.24 → "80.2 kg" (or the lb equivalent). */
export function fmtWeight(kg, withUnit = true) {
  return oneDecimal(toDisplay(kg)) + (withUnit ? ' ' + getUnit() : '');
}

/** -0.43 → "−0.4 kg", 0.3 → "+0.3 kg". */
export function fmtChange(kg, withUnit = true) {
  const v = Math.round(toDisplay(kg) * 10) / 10;
  const sign = v > 0 ? '+' : v < 0 ? '−' : '';
  return sign + oneDecimal(Math.abs(v)) + (withUnit ? ' ' + getUnit() : '');
}

// ---------- Dates ----------
// Dates are 'YYYY-MM-DD' strings. For maths we turn them into whole day numbers
// (days since 1970-01-01), which avoids time-zone surprises.

/** Today's date on this device, as 'YYYY-MM-DD'. */
export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function dayNumber(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d) / 86400000;
}

export function isoFromDay(day) {
  return new Date(day * 86400000).toISOString().slice(0, 10);
}

/** Formats a 'YYYY-MM-DD' or a day number, e.g. "Tue 15 Dec". */
export function fmtDate(isoOrDay, options = { weekday: 'short', day: 'numeric', month: 'short' }) {
  const day = typeof isoOrDay === 'number' ? isoOrDay : dayNumber(isoOrDay);
  return new Date(day * 86400000).toLocaleDateString(undefined, { ...options, timeZone: 'UTC' });
}
