// node split.test.mjs
import assert from 'node:assert/strict';
import { settle } from './split.js';

const e = (paid_by, amount_cents, payer_pct = 50, kind = 'expense') => ({ paid_by, amount_cents, payer_pct, kind });

// A pays 100.00 split 50/50 -> B owes A 50.00
assert.equal(settle([e('a', 10000)], 'a', 'b').bOwesA, 5000);

// odd cents: shares still add up to the amount
const r = settle([e('b', 3333)], 'a', 'b').rows[0];
assert.equal(r.aShare + r.bShare, 3333);
assert.equal(settle([e('b', 3333)], 'a', 'b').bOwesA, -r.aShare);

// payer covers 70%
assert.equal(settle([e('a', 1000, 70)], 'a', 'b').bOwesA, 300);

// shared income A received 20.00 -> A owes B 10.00
assert.equal(settle([e('a', 2000, 50, 'income')], 'a', 'b').bOwesA, -1000);

// settle-up: B pays A 50.00 with payer share 0% -> balance back to zero
assert.equal(settle([e('a', 10000), e('b', 5000, 0)], 'a', 'b').bOwesA, 0);

// totals
const t = settle([e('a', 10000), e('b', 4000)], 'a', 'b');
assert.deepEqual([t.aPaid, t.bPaid, t.aShare, t.bShare, t.bOwesA], [10000, 4000, 7000, 7000, 3000]);

console.log('split ok');
