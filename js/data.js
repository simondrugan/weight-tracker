// All sign-in and storage lives here. Pages only call the exported functions below.
//
// Two backends with the same functions:
//   - Supabase (when js/config.js is filled in): real accounts, data in the cloud.
//   - Demo (when config is empty): any email/password works, data stays in this browser.
//
// A weight entry is always { date: 'YYYY-MM-DD', kg: Number }. Weights are stored in kg;
// pages convert to the user's chosen unit for display.

import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

export const DEMO = !SUPABASE_URL || !SUPABASE_KEY;

const SUPABASE_JS = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/+esm';
const PAGE_SIZE = 1000; // Supabase returns at most 1000 rows per request

let clientPromise = null;
function client() {
  if (!clientPromise) {
    clientPromise = import(SUPABASE_JS).then(({ createClient }) =>
      createClient(SUPABASE_URL, SUPABASE_KEY));
  }
  return clientPromise;
}

// ---------- Auth ----------

/** Returns { email } if signed in, otherwise null. */
export async function getUser() {
  if (DEMO) return JSON.parse(localStorage.getItem('demo.user') || 'null');
  const { data } = await (await client()).auth.getSession();
  return data.session ? { email: data.session.user.email, id: data.session.user.id } : null;
}

export async function signIn(email, password) {
  if (DEMO) {
    localStorage.setItem('demo.user', JSON.stringify({ email }));
    return;
  }
  const { error } = await (await client()).auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
}

export async function signOut() {
  if (DEMO) {
    localStorage.removeItem('demo.user');
    return;
  }
  await (await client()).auth.signOut();
}

// ---------- Weights ----------

/** All entries for the signed-in user, oldest first. */
export async function listWeights() {
  if (DEMO) return demoLoad();
  const sb = await client();
  const rows = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await sb.from('weights')
      .select('date, weight_kg')
      .order('date', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    rows.push(...data);
    if (data.length < PAGE_SIZE) break;
  }
  return rows.map(r => ({ date: r.date, kg: Number(r.weight_kg) }));
}

/** Saves a weight for a day. If that day already has one, it is replaced. */
export async function saveWeight(date, kg) {
  kg = Math.round(kg * 100) / 100;
  if (DEMO) {
    const list = demoLoad().filter(e => e.date !== date);
    list.push({ date, kg });
    demoStore(list);
    return;
  }
  const sb = await client();
  const user = await getUser();
  const { error } = await sb.from('weights')
    .upsert({ user_id: user.id, date, weight_kg: kg }, { onConflict: 'user_id,date' });
  if (error) throw new Error(error.message);
}

export async function deleteWeight(date) {
  if (DEMO) {
    demoStore(demoLoad().filter(e => e.date !== date));
    return;
  }
  const { error } = await (await client()).from('weights').delete().eq('date', date);
  if (error) throw new Error(error.message);
}

// ---------- Demo storage ----------

function demoLoad() {
  const list = JSON.parse(localStorage.getItem('demo.weights') || '[]');
  return list.sort((a, b) => a.date.localeCompare(b.date));
}

function demoStore(list) {
  localStorage.setItem('demo.weights', JSON.stringify(list));
}

/** Demo only: fills the last ~6 months with realistic-looking sample weights. */
export function addSampleData() {
  const list = [];
  let kg = 88;
  const today = new Date();
  for (let i = 180; i >= 0; i--) {
    if (Math.random() < 0.2) continue; // skip some days, like real life
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    kg += -0.035 + (Math.random() - 0.5) * 0.25;
    const noise = (Math.random() - 0.5) * 1.2;
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    list.push({ date, kg: Math.round((kg + noise) * 10) / 10 });
  }
  demoStore(list);
}
