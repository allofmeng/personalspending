// Category totals per month, for the report's comparison charts. Amounts are integer cents.

// months: ['2026-11', '2026-12'], oldest first. Biggest category in the newest month comes first.
export function byMonth(rows, months) {
  const cats = new Map();
  for (const r of rows) {
    const i = months.indexOf(r.spent_on.slice(0, 7));
    if (i < 0) continue;
    if (!cats.has(r.category)) cats.set(r.category, months.map(() => 0));
    cats.get(r.category)[i] += r.amount_cents;
  }
  return [...cats].map(([cat, vals]) => ({ cat, vals }))
    .sort((x, y) => y.vals.at(-1) - x.vals.at(-1) || y.vals.at(-2) - x.vals.at(-2) || x.cat.localeCompare(y.cat));
}

// pct is null when there is nothing to compare with.
export const change = (now, before) => ({ diff: now - before, pct: before ? Math.round((now - before) / before * 100) : null });
