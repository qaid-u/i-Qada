import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PRAYERS, MAX_COUNT, parseDate, missedDays, emptyState, total, adjust, addDays, restore, reset, undo,
  parseState, exportState, estimate,
} from './qada.js';

test('inclusive day count', () => {
  assert.equal(missedDays('2026-01-01', '2026-01-01'), 1);
  assert.equal(missedDays('2026-01-01', '2026-01-31'), 31);
  assert.equal(missedDays('2025-12-31', '2026-01-01'), 2);
});

test('leap years', () => {
  assert.equal(missedDays('2024-01-01', '2024-12-31'), 366);
  assert.equal(missedDays('2100-02-28', '2100-03-01'), 2);
  assert.equal(missedDays('2000-02-28', '2000-03-01'), 3);
});

test('DST changes do not affect the count', () => {
  const before = process.env.TZ;
  for (const zone of ['Europe/London', 'America/New_York', 'Australia/Lord_Howe']) {
    process.env.TZ = zone;
    assert.equal(missedDays('2026-03-01', '2026-04-30'), 61);
    assert.equal(missedDays('2026-10-01', '2026-11-30'), 61);
  }
  if (before === undefined) delete process.env.TZ;
  else process.env.TZ = before;
});

test('bad input is rejected', () => {
  for (const bad of ['', '2026-02-30', '2025-02-29', '2026-13-01', '1/2/2026']) {
    assert.throws(() => parseDate(bad), /valid date/);
  }
  assert.throws(() => missedDays('2026-01-02', '2026-01-01'), /before/);
  assert.throws(() => missedDays('2026-01-01', '2026-01-10', 11), /more than/);
  for (const bad of [-1, 1.5, NaN]) assert.throws(() => missedDays('2026-01-01', '2026-01-10', bad));
  assert.equal(missedDays('2026-01-01', '2026-01-10', 10), 0);
});

test('counts stay within bounds', () => {
  const empty = emptyState();
  assert.equal(adjust(empty, 'Subuh', -1), empty);
  assert.equal(addDays(empty, MAX_COUNT * 2).remaining.Isyak, MAX_COUNT);
});

test('add, make up, undo and reset', () => {
  let state = addDays(emptyState(), 3);
  assert.equal(total(state.remaining), 15);
  state = adjust(state, 'Asar', -1);
  assert.equal(state.remaining.Asar, 2);
  assert.equal(undo(state).remaining.Asar, 3);
  assert.equal(undo(undo(state)).remaining.Asar, 3);
  assert.equal(total(reset(state).remaining), 0);
  assert.equal(total(undo(reset(state)).remaining), 14);
  assert.equal(total(restore(state, emptyState().remaining).remaining), 0);
});

test('a change with no effect keeps the earlier undo', () => {
  const state = adjust(emptyState(), 'Subuh', 1);
  assert.equal(adjust(state, 'Zohor', -1), state);
  assert.equal(addDays(state, 0), state);
});

test('export and import round trip', () => {
  const state = adjust(addDays(emptyState(), 4), 'Zohor', 1);
  assert.deepEqual(parseState(exportState(state)).remaining, state.remaining);
  assert.deepEqual(parseState(JSON.stringify(state)), state);
});

test('corrupt or foreign data is rejected', () => {
  const good = emptyState().remaining;
  const bad = [
    '', 'not json', 'null', '5', '[]', '{}',
    JSON.stringify({ version: 2, remaining: good }),
    JSON.stringify({ version: 1 }),
    JSON.stringify({ version: 1, remaining: { Subuh: 1 } }),
    JSON.stringify({ version: 1, remaining: good, previous: { Subuh: -1 } }),
    ...[-1, 1.5, '3', null, MAX_COUNT + 1].map((n) =>
      JSON.stringify({ version: 1, remaining: { ...good, [PRAYERS[0]]: n } })),
  ];
  for (const text of bad) assert.throws(() => parseState(text), Error, text);
});

test('finish estimate', () => {
  const finish = (...args) => estimate(...args).finish.toISOString().slice(0, 10);
  assert.equal(finish(5, 5, '2026-12-31'), '2026-12-31');
  assert.equal(finish(6, 5, '2026-12-31'), '2027-01-01');
  assert.equal(finish(10, 5, '2024-02-28'), '2024-02-29');
  assert.deepEqual(estimate(0, 5, '2026-01-01'), { days: 0, finish: null });
  for (const bad of [0, -1, 1.5, NaN, 1001]) assert.throws(() => estimate(10, bad, '2026-01-01'));
});
