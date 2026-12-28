// Two-person split. All amounts are integer cents, so shares always add up exactly.
// Shared income (a refund, a joint payout) counts as negative spending and is split the same way.

export function shares(e) {
  const sign = e.kind === 'income' ? -1 : 1;
  const other = Math.round(e.amount_cents * (100 - e.payer_pct) / 100);
  return { paid: sign * e.amount_cents, payer: sign * (e.amount_cents - other), other: sign * other };
}

// a, b: the two person ids. bOwesA < 0 means a owes b.
export function settle(entries, a, b) {
  const t = { aPaid: 0, bPaid: 0, aShare: 0, bShare: 0 };
  const rows = entries.map(e => {
    const s = shares(e), aPaid = e.paid_by === a;
    const aShare = aPaid ? s.payer : s.other, bShare = aPaid ? s.other : s.payer;
    t[aPaid ? 'aPaid' : 'bPaid'] += s.paid;
    t.aShare += aShare;
    t.bShare += bShare;
    return { ...e, aShare, bShare };
  });
  return { rows, ...t, bOwesA: t.aPaid - t.aShare };
}
