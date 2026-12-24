import {
  PRAYERS, MAX_COUNT, parseState, exportState, emptyState, total, missedDays,
  adjust, addDays, restore, reset, undo, estimate,
} from './qada.js';

const KEY = 'i-qada';
const $ = (id) => document.getElementById(id);
const say = (id, text) => { $(id).textContent = text; };

let state = load();
let preview = null;

function load() {
  let raw = null;
  try {
    raw = localStorage.getItem(KEY);
    return raw === null ? emptyState() : parseState(raw);
  } catch (error) {
    if (raw === null) {
      say('warning', 'This browser is blocking storage, so your record will not be saved. Use Export to keep a copy.');
    } else {
      // Keep the unreadable text so that the next save cannot destroy it.
      try { localStorage.setItem(`${KEY}-corrupt`, raw); } catch { /* storage full */ }
      say('warning', `Your saved record could not be read (${error.message}) Starting empty. Import a backup to restore it.`);
    }
    return emptyState();
  }
}

function commit(next, message) {
  if (next === state) return;
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    say('warning', 'Your last change could not be saved in this browser. Use Export to keep a copy.');
  }
  render();
  say('status', message);
}

const rows = PRAYERS.map((prayer) => {
  const item = document.createElement('li');
  const name = document.createElement('span');
  name.className = 'name';
  name.textContent = prayer;
  const count = document.createElement('span');
  count.className = 'count';
  const button = (label, delta, what) => {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = label;
    el.setAttribute('aria-label', `${what} ${prayer}`);
    el.addEventListener('click', () => {
      const next = adjust(state, prayer, delta);
      commit(next, `${prayer}: ${next.remaining[prayer]} remaining.`);
    });
    return el;
  };
  const done = button('Made up', -1, 'Log one made up:');
  const missed = button('Add missed', 1, 'Add one missed:');
  item.append(name, count, done, missed);
  $('prayers').append(item);
  return { prayer, count, done, missed };
});

function render() {
  for (const { prayer, count, done, missed } of rows) {
    const n = state.remaining[prayer];
    count.textContent = n.toLocaleString();
    // aria-disabled, not disabled, so keyboard focus is not lost when a count reaches zero.
    done.setAttribute('aria-disabled', n === 0);
    missed.setAttribute('aria-disabled', n === MAX_COUNT);
  }
  say('total', total(state.remaining).toLocaleString());
  $('undo').setAttribute('aria-disabled', !state.previous);
  renderEstimate();
}

function renderEstimate() {
  const count = total(state.remaining);
  const now = new Date();
  const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
    .map((n) => String(n).padStart(2, '0')).join('-');
  try {
    const { days, finish } = estimate(count, Number($('per-day').value), today);
    say('estimate', days
      ? `${days.toLocaleString()} ${days === 1 ? 'day' : 'days'}, starting today. Finish date: ${finish.toLocaleDateString(undefined, { dateStyle: 'long', timeZone: 'UTC' })}.`
      : 'Nothing remaining.');
  } catch (error) {
    say('estimate', error.message);
  }
}

function clearPreview() {
  preview = null;
  $('add').hidden = true;
  say('preview', '');
}

$('calculator').addEventListener('input', clearPreview);
$('calculator').addEventListener('submit', (event) => {
  event.preventDefault();
  clearPreview();
  try {
    const days = missedDays($('start').value, $('end').value, Number($('excluded').value));
    say('preview', `${days.toLocaleString()} of each prayer, ${(days * PRAYERS.length).toLocaleString()} in total.`);
    if (days > 0) {
      preview = days;
      $('add').hidden = false;
    }
  } catch (error) {
    say('preview', error.message);
  }
});
$('add').addEventListener('click', () => {
  if (preview === null) return;
  const days = preview;
  clearPreview();
  say('preview', 'Added to your record.');
  const next = addDays(state, days);
  commit(next, `Added ${days} of each prayer. Total remaining: ${total(next.remaining)}.`);
  $('calculator').querySelector('[type=submit]').focus();
});

$('undo').addEventListener('click', () => {
  const next = undo(state);
  commit(next, `Undone. Total remaining: ${total(next.remaining)}.`);
});
$('per-day').addEventListener('input', renderEstimate);

$('export').addEventListener('click', () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([exportState(state)], { type: 'application/json' }));
  link.download = 'i-qada-backup.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 0);
});

$('import').addEventListener('change', async (event) => {
  const [file] = event.target.files;
  event.target.value = '';
  if (!file) return;
  try {
    if (file.size > 100_000) throw new Error('The file is too large.');
    const { remaining } = parseState(await file.text());
    if (!confirm('Replace your current record with the imported one?')) return;
    commit(restore(state, remaining), 'Record imported.');
    say('backup-message', 'Record imported.');
  } catch (error) {
    say('backup-message', `Import failed. ${error.message}`);
  }
});

$('reset').addEventListener('click', () => {
  if (confirm('Set all five counts to zero?')) commit(reset(state), 'All counts reset to zero.');
});

// Another tab saved: take its record so this tab does not overwrite it.
addEventListener('storage', (event) => {
  if (event.key !== KEY && event.key !== null) return;
  state = load();
  render();
});

render();
