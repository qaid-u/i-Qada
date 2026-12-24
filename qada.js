export const PRAYERS = ['Subuh', 'Zohor', 'Asar', 'Maghrib', 'Isyak'];
export const MAX_COUNT = 10_000_000;
export const MAX_PER_DAY = 1000;
const DAY = 86_400_000;

// "YYYY-MM-DD" to UTC milliseconds, so DST never changes a day count.
export function parseDate(text) {
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
    const date = new Date(`${text}T00:00:00Z`);
    // The round trip rejects rolled-over dates such as 30 February.
    if (!Number.isNaN(date.getTime()) && date.toISOString().startsWith(text)) return date.getTime();
  }
  throw new Error('Enter a valid date.');
}

export function missedDays(start, end, excluded = 0) {
  const days = (parseDate(end) - parseDate(start)) / DAY + 1;
  if (days < 1) throw new Error('The end date is before the start date.');
  if (!Number.isInteger(excluded) || excluded < 0) throw new Error('Days to exclude must be a whole number, 0 or more.');
  if (excluded > days) throw new Error(`Days to exclude (${excluded}) is more than the days in the period (${days}).`);
  return days - excluded;
}

const clamp = (n) => Math.min(MAX_COUNT, Math.max(0, n));
const each = (fn) => Object.fromEntries(PRAYERS.map((p) => [p, fn(p)]));

export const emptyState = () => ({ version: 1, remaining: each(() => 0), previous: null });
export const total = (remaining) => PRAYERS.reduce((sum, p) => sum + remaining[p], 0);

// Every change goes through here so that it can be undone. A change with no effect keeps the old undo.
function replace(state, remaining) {
  if (PRAYERS.every((p) => remaining[p] === state.remaining[p])) return state;
  return { version: 1, remaining, previous: state.remaining };
}
export const adjust = (state, prayer, delta) =>
  replace(state, { ...state.remaining, [prayer]: clamp(state.remaining[prayer] + delta) });
export const addDays = (state, days) => replace(state, each((p) => clamp(state.remaining[p] + days)));
export const restore = (state, remaining) => replace(state, { ...remaining });
export const reset = (state) => replace(state, emptyState().remaining);
export const undo = (state) =>
  state.previous ? { version: 1, remaining: state.previous, previous: null } : state;

function readCounts(counts) {
  return each((p) => {
    const n = counts?.[p];
    if (!Number.isInteger(n) || n < 0 || n > MAX_COUNT) throw new Error(`Invalid count for ${p}.`);
    return n;
  });
}

// Used for both localStorage and imported files. Throws on anything unexpected.
export function parseState(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('The data is not valid JSON.');
  }
  if (data?.version !== 1) throw new Error('This is not i-Qada data.');
  return {
    version: 1,
    remaining: readCounts(data.remaining),
    previous: data.previous ? readCounts(data.previous) : null,
  };
}

export const exportState = (state) => JSON.stringify({ version: 1, remaining: state.remaining }, null, 2);

// today is "YYYY-MM-DD"; today counts as the first day of making up.
export function estimate(count, perDay, today) {
  if (!Number.isInteger(perDay) || perDay < 1 || perDay > MAX_PER_DAY) {
    throw new Error(`Prayers per day must be a whole number from 1 to ${MAX_PER_DAY}.`);
  }
  const days = Math.ceil(count / perDay);
  return { days, finish: days ? new Date(parseDate(today) + (days - 1) * DAY) : null };
}
