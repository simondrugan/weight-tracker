// Log page (log.html): enter a weight, see and edit recent entries.

import { listWeights, saveWeight, deleteWeight } from './data.js';
import {
  requireUser, getUnit, setUnit, toDisplay, fromDisplay,
  fmtWeight, fmtChange, fmtDate, todayISO,
} from './common.js';

await requireUser();

const RECENT_COUNT = 14;

const form = document.getElementById('log-form');
const weightInput = document.getElementById('weight');
const dateInput = document.getElementById('date');
const dateHint = document.getElementById('date-hint');
const saveButton = form.querySelector('button[type="submit"]');
const status = document.getElementById('status');
const recentList = document.getElementById('recent');
const unitButtons = document.querySelectorAll('[data-unit]');

let entries = []; // oldest first

dateInput.value = todayISO();
dateInput.max = todayISO();

function setStatus(message, kind = '') {
  status.className = 'status ' + kind;
  status.textContent = message;
}

function entryFor(date) {
  return entries.find(e => e.date === date);
}

// Shows "Update" instead of "Save" when the chosen day already has a weight.
function updateSaveButton() {
  const exists = Boolean(entryFor(dateInput.value));
  saveButton.textContent = exists ? 'Update' : 'Save';
  dateHint.hidden = !exists;
}

function renderUnit() {
  const unit = getUnit();
  unitButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.unit === unit)));
  const last = entries[entries.length - 1];
  weightInput.placeholder = last ? toDisplay(last.kg).toFixed(1) : '';
}

function renderRecent() {
  recentList.replaceChildren();
  const recent = entries.slice(-RECENT_COUNT).reverse();
  if (recent.length === 0) {
    const li = document.createElement('li');
    li.textContent = 'Nothing logged yet.';
    li.className = 'sub';
    recentList.append(li);
    return;
  }
  recent.forEach((entry) => {
    const index = entries.indexOf(entry);
    const previous = entries[index - 1];

    const li = document.createElement('li');
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.className = 'entry';
    edit.innerHTML = '<span></span><span class="w"></span><span class="d"></span>';
    edit.children[0].textContent = fmtDate(entry.date);
    edit.children[1].textContent = fmtWeight(entry.kg);
    edit.children[2].textContent = previous ? fmtChange(entry.kg - previous.kg) : '';
    edit.addEventListener('click', () => {
      dateInput.value = entry.date;
      weightInput.value = toDisplay(entry.kg).toFixed(1);
      updateSaveButton();
      weightInput.focus();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'delete';
    del.textContent = '✕';
    del.setAttribute('aria-label', `Delete ${fmtDate(entry.date)}`);
    del.addEventListener('click', async () => {
      if (!confirm(`Delete ${fmtWeight(entry.kg)} on ${fmtDate(entry.date)}?`)) return;
      try {
        await deleteWeight(entry.date);
        setStatus(`Deleted ${fmtDate(entry.date)}.`);
        await refresh();
      } catch (err) {
        setStatus(`Couldn't delete: ${err.message}`, 'error');
      }
    });

    li.append(edit, del);
    recentList.append(li);
  });
}

async function refresh() {
  entries = await listWeights();
  renderRecent();
  renderUnit();
  updateSaveButton();
}

unitButtons.forEach(button => button.addEventListener('click', () => {
  // Convert whatever is typed so switching units doesn't change the weight.
  const typed = parseFloat(weightInput.value);
  const kg = Number.isFinite(typed) ? fromDisplay(typed) : null;
  setUnit(button.dataset.unit);
  if (kg !== null) weightInput.value = toDisplay(kg).toFixed(1);
  renderUnit();
  renderRecent();
}));

dateInput.addEventListener('change', updateSaveButton);

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const value = parseFloat(weightInput.value.replace(',', '.'));
  const kg = fromDisplay(value);
  if (!Number.isFinite(kg) || kg < 20 || kg > 500) {
    setStatus('Please enter a realistic weight.', 'error');
    return;
  }
  const date = dateInput.value;
  saveButton.disabled = true;
  setStatus('Saving…');
  try {
    await saveWeight(date, kg);
    setStatus(`Saved ${fmtWeight(kg)} for ${fmtDate(date)} ✓`, 'ok');
    weightInput.value = '';
    dateInput.value = todayISO();
    await refresh();
  } catch (err) {
    setStatus(`Couldn't save: ${err.message}`, 'error');
  } finally {
    saveButton.disabled = false;
  }
});

try {
  await refresh();
  weightInput.focus();
} catch (err) {
  setStatus(`Couldn't load your weights: ${err.message}`, 'error');
}
