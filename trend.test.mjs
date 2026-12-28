// node trend.test.mjs
import assert from 'node:assert/strict';
import { byMonth, change } from './trend.js';

const e = (spent_on, category, amount_cents) => ({ spent_on, category, amount_cents });
const months = ['2025-12', '2026-01'];
const rows = [e('2025-12-31', 'Bills', 500), e('2026-01-01', 'Food', 300), e('2026-01-31', 'Food', 200),
  e('2025-12-01', 'Travel', 900), e('2025-11-30', 'Food', 999)];  // the last one is outside the range

// sums per month, zero-filled; newest month sorts first, the month before breaks ties
assert.deepEqual(byMonth(rows, months), [
  { cat: 'Food', vals: [0, 500] }, { cat: 'Travel', vals: [900, 0] }, { cat: 'Bills', vals: [500, 0] }]);
assert.deepEqual(byMonth([], months), []);

assert.deepEqual(change(150, 100), { diff: 50, pct: 50 });
assert.deepEqual(change(0, 100), { diff: -100, pct: -100 });
assert.deepEqual(change(100, 0), { diff: 100, pct: null });

console.log('trend ok');
