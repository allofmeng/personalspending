// In-memory stand-in for supabase-js, loaded by index.html?demo. Sample data, resets on reload.
// ponytail: implements only the query calls index.html uses; add more here if the app starts using them.
const ME = { id: 'u-alice', email: 'alice@example.com' };
const db = { people: [{ id: 'u-bob', name: 'bob' }], entries: [], issues: [] };
let nextId = 1;
const add = o => db.entries.push({ id: nextId++, owner: ME.id, paid_by: ME.id, payer_pct: 50, shared: false, description: '', ...o });
const m = new Date().toLocaleDateString('en-CA').slice(0, 7);
add({ spent_on: `${m}-03`, kind: 'expense', amount_cents: 128000, category: 'Bills', description: 'Electricity', shared: true });
add({ spent_on: `${m}-05`, kind: 'expense', amount_cents: 64250, category: 'Groceries', description: 'Wellcome', shared: true, owner: 'u-bob', paid_by: 'u-bob' });
add({ spent_on: `${m}-09`, kind: 'expense', amount_cents: 45000, category: 'Food & Drink', description: 'Dinner out', shared: true, paid_by: 'u-bob', payer_pct: 70 });
add({ spent_on: `${m}-11`, kind: 'expense', amount_cents: 3850, category: 'Transport', description: 'Octopus top-up' });
add({ spent_on: `${m}-15`, kind: 'income', amount_cents: 2500000, category: 'Income', description: 'Salary' });
add({ spent_on: `${m}-18`, kind: 'expense', amount_cents: 7800, category: 'Subscriptions', description: 'Netflix', shared: true });
add({ spent_on: `${m}-09`, kind: 'expense', amount_cents: 4200, category: 'Food & Drink', description: 'Coffee' });
add({ spent_on: `${m}-09`, kind: 'expense', amount_cents: 16800, category: 'Shopping', description: 'Book' });
add({ spent_on: `${m}-09`, kind: 'expense', amount_cents: 9500, category: 'Health & Wellbeing', description: 'Pharmacy' });
add({ spent_on: `${m}-12`, kind: 'expense', amount_cents: 32000, category: 'Entertainment', description: 'Concert tickets', shared: true, paid_by: 'u-bob' });
add({ spent_on: `${m}-14`, kind: 'expense', amount_cents: 28000, category: 'Travel', description: 'Shinkansen', shared: true, book: 'Trip to JPN', paid_by: 'u-bob' });
add({ spent_on: new Date().toLocaleDateString('en-CA'), kind: 'expense', amount_cents: 6500, category: 'Food & Drink', description: 'Lunch' });
// five earlier months, so the report has something to compare
for (let i = 1; i <= 5; i++) {
  const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i);
  const past = d.toLocaleDateString('en-CA').slice(0, 7);
  add({ spent_on: `${past}-03`, kind: 'expense', amount_cents: 90000 + i * 9000, category: 'Bills', description: 'Electricity', shared: true });
  add({ spent_on: `${past}-08`, kind: 'expense', amount_cents: 82000 - i * 7000, category: 'Groceries', description: 'Wellcome', shared: true, paid_by: 'u-bob' });
  if (i % 2) add({ spent_on: `${past}-20`, kind: 'expense', amount_cents: 30000 + i * 4000, category: 'Food & Drink', description: 'Dinner out', shared: true });
  add({ spent_on: `${past}-12`, kind: 'expense', amount_cents: 9000 + i * 1500, category: 'Shopping', description: 'Clothes' });
}

class Query {
  constructor(table) { this.table = table; this.filters = []; this.orders = []; this.op = 'select'; }
  select() { return this; }
  eq(k, v) { this.filters.push(r => r[k] === v); return this; }
  gte(k, v) { this.filters.push(r => r[k] >= v); return this; }
  lt(k, v) { this.filters.push(r => r[k] < v); return this; }
  lte(k, v) { this.filters.push(r => r[k] <= v); return this; }
  order(k, o = {}) { this.orders.push([k, o.ascending !== false]); return this; }
  range(a, b) { this.rng = [a, b]; return this; }
  insert(rows) { this.op = 'insert'; this.rows = [].concat(rows); return this; }
  upsert(row) { this.op = 'upsert'; this.rows = [row]; return this; }
  update(patch) { this.op = 'update'; this.patch = patch; return this; }
  delete() { this.op = 'delete'; return this; }
  run() {
    const rows = db[this.table], match = r => this.filters.every(f => f(r));
    if (this.op === 'insert') {
      this.rows.forEach(r => this.table === 'entries' ? add(r)
        : rows.push({ id: nextId++, reporter: ME.id, status: 'open', screenshots: [], created_at: new Date().toISOString(), ...r }));
      return null;
    }
    if (this.op === 'upsert') { if (!rows.some(r => r.id === this.rows[0].id)) rows.push(this.rows[0]); return null; }
    if (this.op === 'update') { rows.filter(match).forEach(r => Object.assign(r, this.patch)); return null; }
    if (this.op === 'delete') { db[this.table] = rows.filter(r => !match(r)); return null; }
    let out = rows.filter(match).filter(r => this.table !== 'entries' || r.shared || r.owner === ME.id);
    for (const [k, asc] of [...this.orders].reverse()) out.sort((x, y) => (x[k] > y[k] ? 1 : x[k] < y[k] ? -1 : 0) * (asc ? 1 : -1));
    if (this.rng) out = out.slice(this.rng[0], this.rng[1] + 1);
    return structuredClone(out);
  }
  then(ok, no) { return Promise.resolve({ data: this.run(), error: null }).then(ok, no); }
}

export const createClient = () => ({
  from: table => new Query(table),
  auth: {
    getSession: async () => ({ data: { session: { user: ME } } }),
    signInWithOtp: async () => ({ error: null }),
    signOut: async () => alert('Demo mode: sign-out does nothing.'),
    onAuthStateChange: () => {},
  },
});
