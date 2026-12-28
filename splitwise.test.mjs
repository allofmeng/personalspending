// node splitwise.test.mjs
import assert from 'node:assert/strict';
import { fromSplitwise } from './splitwise.js';
import { settle } from './split.js';

const csv = `Date,Description,Category,Cost,Currency,Ann Lee,Ben Ho

2026-07-06,Deposit,General,300.00,HKD,-150.00,150.00
2026-07-07,Dinner ,Dining out,145.00,HKD,72.50,-72.50
2026-07-08,"Hotel, food ""etc.""",Hotel,69.15,HKD,34.57,-34.57
2026-07-10,Ann L. paid Ben H.,Payment,50.00,HKD,50.00,-50.00
2026-08-01,Rent Ann,Rent,6750.00,HKD,0.00,0.00
2026-08-02,Ticket,Plane,10.00,USD,5.00,-5.00

2026-12-28,Total balance, , ,HKD,7.08,-7.08
`;
const sw = fromSplitwise(csv, 'HKD');
assert.deepEqual(sw.names, ['Ann Lee', 'Ben Ho']);
assert.equal(sw.entries.length, 5);
assert.equal(sw.skipped, 1);  // the USD row
assert.equal(sw.total, 708);
const [deposit, dinner, hotel, pay, rent] = sw.entries;
assert.deepEqual([deposit.paid_by, deposit.payer_pct, deposit.category], [1, 50, 'General']);
assert.deepEqual([dinner.paid_by, dinner.description, dinner.category], [0, 'Dinner', 'Food & Drink']);
assert.equal(hotel.description, 'Hotel, food "etc."');
assert.deepEqual([pay.paid_by, pay.payer_pct, pay.category], [0, 0, 'Settlement']);
assert.deepEqual([rent.paid_by, rent.payer_pct], [0, 100]);
assert.equal(settle(sw.entries, 0, 1).bOwesA, sw.total);  // the app's balance matches Splitwise's
assert.throws(() => fromSplitwise('date,amount\n', 'HKD'));
console.log('splitwise ok');
