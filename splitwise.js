// Splitwise "Export as spreadsheet" CSV (a two-person group) → shared entries.
// Columns: Date,Description,Category,Cost,Currency,<person 1>,<person 2>. Each person column is that person's net
// for the row: positive = they paid and are owed it, negative = they owe it. So the payer is the positive one.
// paid_by comes back as 0 or 1 (the column); the app swaps in real person ids.

const CAT = { 'Dining out': 'Food & Drink', Liquor: 'Food & Drink', Groceries: 'Groceries', Movies: 'Entertainment',
  Taxi: 'Transport', 'Bus/train': 'Transport', 'Gas/fuel': 'Transport', Parking: 'Transport', Hotel: 'Travel', Plane: 'Travel',
  Rent: 'Bills', Mortgage: 'Bills', Electricity: 'Bills', 'Heat/gas': 'Bills', Water: 'Bills', 'TV/Phone/Internet': 'Bills',
  'Household supplies': 'Shopping', Furniture: 'Shopping', Clothing: 'Shopping', Electronics: 'Shopping', Gifts: 'Gifts',
  Medical: 'Health & Wellbeing', Payment: 'Settlement' };

export function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

const cents = s => Math.round(parseFloat(s) * 100);

// total: Splitwise's own "Total balance" for person 1 (same sign as settle()'s bOwesA), or null if the file has none.
export function fromSplitwise(text, currency) {
  const [head, ...rows] = parseCsv(text.replace(/^\uFEFF/, ''));
  if (head?.[0] !== 'Date' || head[3] !== 'Cost' || head.length !== 7) {
    throw new Error('This is not a Splitwise export for two people (expected Date, Description, Category, Cost, Currency and two names).');
  }
  const entries = [];
  let total = null, skipped = 0;
  for (const r of rows) {
    if (r.length < 7 || !r[0]) continue;  // blank lines
    if (r[1].trim() === 'Total balance') { total = cents(r[5]); continue; }
    const cost = cents(r[3]), net = [cents(r[5]), cents(r[6])];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r[0]) || !(cost > 0) || r[4] !== currency || net.some(isNaN)) { skipped++; continue; }
    // ponytail: if neither is owed anything, one person covered it for themselves; the file doesn't say who, so it goes to person 1
    const payer = net[0] > 0 ? 0 : net[1] > 0 ? 1 : 0;
    entries.push({ spent_on: r[0], description: r[1].trim().slice(0, 200), category: CAT[r[2]] ?? (r[2].trim() || 'General'),
      kind: 'expense', amount_cents: cost, shared: true, paid_by: payer,
      payer_pct: Math.round((cost - net[payer]) / cost * 100) });  // ponytail: whole percents; uneven splits can be off by a cent
  }
  return { names: head.slice(5), entries, total, skipped };
}
