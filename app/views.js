// HomeLedger views: pure render functions from state -> HTML strings. Charts are inline SVG
// drawn from the same numbers the tables show, so the pictures can never disagree with the text.

import { CATEGORIES, categoryById, HISTORY, DEBTS } from './data.js';

export const money = (v) =>
  (v < 0 ? '-$' : '$') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const money0 = (v) => '$' + Math.round(v).toLocaleString('en-US');
export const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
export const fmtDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

export function monthTx(state, ym) {
  return state.transactions.filter((t) => t.date.startsWith(ym));
}
export function totals(state, ym) {
  const tx = monthTx(state, ym);
  const income = tx.filter((t) => t.kind === 'income').reduce((s, t) => s + t.amount, 0);
  const spent = tx.filter((t) => t.kind === 'expense').reduce((s, t) => s + t.amount, 0);
  const saved = tx.filter((t) => t.kind === 'expense' && t.category === 'savings').reduce((s, t) => s + t.amount, 0);
  return { income, spent, saved, left: income - spent, count: tx.length };
}
export function spentByCategory(state, ym) {
  const out = {};
  for (const t of monthTx(state, ym)) if (t.kind === 'expense') out[t.category] = (out[t.category] || 0) + t.amount;
  return out;
}

function donut(state, ym) {
  const by = spentByCategory(state, ym);
  const entries = CATEGORIES.map((c) => [c, by[c.id] || 0]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((s, [, v]) => s + v, 0) || 1;
  const R = 84, C = 2 * Math.PI * R;
  let acc = 0, segs = '';
  for (const [c, v] of entries) {
    const frac = v / total;
    segs += `<circle r="${R}" cx="110" cy="110" fill="none" stroke="${c.color}" stroke-width="30"
      stroke-dasharray="${(frac * C).toFixed(1)} ${C.toFixed(1)}" stroke-dashoffset="${(-acc * C).toFixed(1)}"
      transform="rotate(-90 110 110)"><title>${esc(c.name)}: ${money(v)} (${Math.round(frac * 100)}%)</title></circle>`;
    acc += frac;
  }
  const legend = entries.map(([c, v]) =>
    `<li><span class="dot" style="background:${c.color}"></span>${esc(c.name)}<strong>${money(v)}</strong><em>${Math.round((v / total) * 100)}%</em></li>`).join('');
  return `<div class="donut-wrap"><svg viewBox="0 0 220 220" class="donut" role="img" aria-label="Spending by category">${segs}
    <text x="110" y="104" class="donut-total">${money0(total)}</text><text x="110" y="126" class="donut-sub">spent</text></svg>
    <ul class="legend">${legend}</ul></div>`;
}

function budgetRows(state, ym, editable) {
  const by = spentByCategory(state, ym);
  return CATEGORIES.map((c) => {
    const limit = state.budgets[c.id] || 0;
    const spent = by[c.id] || 0;
    const pct = limit > 0 ? Math.min(100, Math.round((spent / limit) * 100)) : 0;
    const state2 = spent > limit ? 'over' : pct >= 85 ? 'warn' : 'ok';
    const left = limit - spent;
    return `<div class="budget-row">
      <div class="budget-head"><span class="cat-chip" style="--c:${c.color}">${c.icon}</span>
        <span class="budget-name">${esc(c.name)}</span>
        <span class="budget-nums">${money(spent)} <span class="muted">of</span> ${money(limit)}</span></div>
      <div class="bar ${state2}"><span style="width:${pct}%"></span></div>
      <div class="budget-foot"><span>${pct}% used</span>
        <span class="${left < 0 ? 'neg' : ''}">${left < 0 ? money(-left) + ' over budget' : money(left) + ' left'}</span>
        ${editable ? `<label class="limit-edit">Limit $<input type="number" min="0" step="10" value="${limit}" data-budget-input="${c.id}" aria-label="Monthly limit for ${esc(c.name)}"></label>` : ''}
      </div></div>`;
  }).join('');
}

export function dashboard(state, ym, label) {
  const t = totals(state, ym);
  const rate = t.income > 0 ? Math.round((t.saved / t.income) * 100) : 0;
  const by = spentByCategory(state, ym);
  const over = CATEGORIES.filter((c) => (by[c.id] || 0) > (state.budgets[c.id] || 0));
  const recent = [...monthTx(state, ym)].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  const due = state.bills.filter((b) => !b.paid);
  const dueTotal = due.reduce((s, b) => s + b.amount, 0);
  return `
  <section class="hero">
    <div><h1>${esc(label)} at a glance</h1>
    <p class="lede">The Millers earned <strong>${money(t.income)}</strong>, spent <strong>${money(t.spent)}</strong> and put <strong>${money(t.saved)}</strong> into savings — a ${rate}% savings rate. ${over.length ? `Watch out: ${over.map((c) => esc(c.name)).join(', ')} ${over.length > 1 ? 'are' : 'is'} over budget.` : 'Every category is inside its limit.'}</p></div>
    <div class="hero-left"><span>Left to spend</span><strong>${money(t.left)}</strong><small>after savings &amp; all spending</small></div>
  </section>
  <section class="cards">
    <article class="card"><span>Income</span><strong>${money(t.income)}</strong><small>${monthTx(state, ym).filter((x) => x.kind === 'income').length} payments in</small></article>
    <article class="card"><span>Spent</span><strong>${money(t.spent)}</strong><small>${t.count} transactions this month</small></article>
    <article class="card"><span>Saved</span><strong>${money(t.saved)}</strong><small>${rate}% of income — target 10%+</small></article>
    <article class="card"><span>Bills still due</span><strong>${money(dueTotal)}</strong><small>${due.length} unpaid bill${due.length === 1 ? '' : 's'} before month end</small></article>
  </section>
  ${healthStrip(state, ym)}
  <section class="grid-2">
    <article class="panel"><h2>Spending by category</h2>${donut(state, ym)}</article>
    <article class="panel"><h2>Budgets</h2><div class="budget-list compact">${budgetRows(state, ym, false)}</div>
      <p class="panel-link"><a href="#/budget">Open the full budget →</a></p></article>
  </section>
  <section class="grid-2">
    <article class="panel"><h2>Recent activity</h2>${txTable(recent, state)}<p class="panel-link"><a href="#/transactions">See all transactions →</a></p></article>
    <article class="panel"><h2>Coming up</h2>${billList(due, state, true)}<p class="panel-link"><a href="#/bills">All bills →</a></p></article>
  </section>`;
}

export function txTable(list, state) {
  if (!list.length) return '<p class="empty">No transactions here yet. Add one with the button above.</p>';
  return `<table class="tx"><tbody>${list.map((t) => {
    const c = categoryById(t.category);
    return `<tr><td class="tx-date">${fmtDate(t.date)}</td>
      <td><span class="cat-chip sm" style="--c:${c.color}">${c.icon}</span> ${esc(t.note)}<small class="tx-cat">${t.kind === 'income' ? 'Income' : esc(c.name)}</small></td>
      <td class="tx-amt ${t.kind}">${t.kind === 'income' ? '+' : '−'}${money(t.amount).slice(0)}</td></tr>`;
  }).join('')}</tbody></table>`;
}

export function budget(state, ym) {
  const by = spentByCategory(state, ym);
  const groups = { need: 0, want: 0, save: 0 };
  for (const c of CATEGORIES) groups[c.group] += by[c.id] || 0;
  const spent = groups.need + groups.want + groups.save || 1;
  const split = [['Needs', groups.need, 50], ['Wants', groups.want, 30], ['Savings', groups.save, 20]]
    .map(([name, v, target]) => {
      const pct = Math.round((v / spent) * 100);
      return `<div class="split-row"><span>${name}</span><div class="bar ${Math.abs(pct - target) <= 7 ? 'ok' : 'warn'}"><span style="width:${pct}%"></span></div><strong>${pct}%</strong><small>rule of thumb ${target}%</small></div>`;
    }).join('');
  return `<section class="page-head"><h1>Monthly budget</h1>
    <p class="lede">One limit per category. Edit any limit and the bars, the overview and the warnings update everywhere. Limits are for the month you are viewing; the household reviews them on the last Sunday of each month.</p></section>
  <article class="panel"><h2>The 50 / 30 / 20 check</h2><p class="muted">Of what went out this month (spending + savings):</p>${split}
    <p class="insight">Savings are counted as money “spent” on purpose — the Millers pay themselves first, on the 2nd, before discretionary spending starts.</p></article>
  <article class="panel"><h2>Category limits</h2><div class="budget-list">${budgetRows(state, ym, true)}</div></article>`;
}

export function transactions(state, ym, filter) {
  let list = [...monthTx(state, ym)].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  if (filter.cat && filter.cat !== 'all') list = list.filter((t) => t.category === filter.cat);
  if (filter.q) list = list.filter((t) => t.note.toLowerCase().includes(filter.q.toLowerCase()));
  const opts = ['<option value="all">All categories</option>']
    .concat(CATEGORIES.map((c) => `<option value="${c.id}" ${filter.cat === c.id ? 'selected' : ''}>${esc(c.name)}</option>`)).join('');
  const rows = list.map((t) => {
    const c = categoryById(t.category);
    return `<tr><td class="tx-date">${fmtDate(t.date)}</td>
      <td><span class="cat-chip sm" style="--c:${c.color}">${c.icon}</span> ${esc(t.note)}<small class="tx-cat">${t.kind === 'income' ? 'Income' : esc(c.name)}</small></td>
      <td class="tx-amt ${t.kind}">${t.kind === 'income' ? '+' : '−'}${money(t.amount)}</td>
      <td><button class="btn tiny danger" data-delete-tx="${t.id}">Delete</button></td></tr>`;
  }).join('');
  const t = totals(state, ym);
  return `<section class="page-head"><h1>Transactions</h1>
    <p class="lede">${list.length} shown for this month · ${money(t.income)} in · ${money(t.spent)} out. Add, filter or delete — everything recalculates instantly.</p></section>
  <div class="filters"><label>Category <select id="filter-cat">${opts}</select></label>
    <label>Search <input id="filter-q" type="search" placeholder="groceries, rent, cinema…" value="${esc(filter.q || '')}"></label></div>
  <article class="panel"><table class="tx full"><tbody>${rows || '<tr><td class="empty">Nothing matches. Try a different filter, or add the transaction.</td></tr>'}</tbody></table></article>`;
}

export function billList(list, state, compact) {
  if (!list.length) return '<p class="empty">All bills are paid. Nothing due.</p>';
  return `<ul class="bills">${[...list].sort((a, b) => a.dueDay - b.dueDay).map((b) => {
    const c = categoryById(b.category);
    return `<li><span class="cat-chip" style="--c:${c.color}">${c.icon}</span>
      <div class="bill-main"><strong>${esc(b.name)}</strong><small>Due on the ${b.dueDay}${['st', 'nd', 'rd'][((b.dueDay + 90) % 100 - 10) % 10 - 1] || 'th'} · ${esc(c.name)}</small></div>
      <strong>${money(b.amount)}</strong>
      ${compact ? '' : `<button class="btn tiny ${b.paid ? 'ghost' : 'primary'}" data-toggle-bill="${b.id}">${b.paid ? 'Paid ✓ — undo' : 'Mark paid'}</button>`}
      ${b.paid && !compact ? '<span class="paid-tag">Paid</span>' : ''}</li>`;
  }).join('')}</ul>`;
}

export function bills(state, ym) {
  const paid = state.bills.filter((b) => b.paid);
  const due = state.bills.filter((b) => !b.paid);
  const sum = (xs) => xs.reduce((s, b) => s + b.amount, 0);
  return `<section class="page-head"><h1>Bills &amp; recurring payments</h1>
    <p class="lede">The fixed costs that leave the account whether the month is good or bad: <strong>${money(sum(state.bills))}</strong> in total, <strong>${money(sum(paid))}</strong> already paid, <strong>${money(sum(due))}</strong> still to go. Marking a bill paid here is a checklist — the money itself is in Transactions.</p></section>
  <article class="panel"><h2>Still due this month</h2>${billList(due, state, false)}</article>
  <article class="panel"><h2>Paid</h2>${billList(paid, state, false)}</article>
  <article class="panel"><h2>Why this page exists</h2><p class="insight">Most “we overspent again” months are actually bill pile-ups: rent, insurance and lessons landing in the same week. HomeLedger keeps them visible from day one, so the Overview’s “left to spend” is never a surprise.</p></article>`;
}

export function goals(state) {
  const cards = state.goals.map((g) => {
    const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
    return `<article class="panel goal"><h2>${esc(g.name)}</h2>
      <div class="goal-nums"><strong>${money(g.saved)}</strong><span>of ${money(g.target)} · ${pct}%</span></div>
      <div class="bar ok"><span style="width:${pct}%"></span></div>
      <p class="muted">${esc(g.note)}</p>
      <form class="goal-form" data-goal-form="${g.id}"><label>Add $<input type="number" min="1" step="1" value="50" required></label>
      <button class="btn primary" type="submit">Contribute</button></form>
      <p class="muted">${money(g.target - g.saved)} to go${g.id === 'g1' ? ' — at $600/month this lands in about 5 months' : ''}.</p></article>`;
  }).join('');
  const totalSaved = state.goals.reduce((s, g) => s + g.saved, 0);
  const totalTarget = state.goals.reduce((s, g) => s + g.target, 0);
  return `<section class="page-head"><h1>Savings goals</h1>
    <p class="lede">${money(totalSaved)} saved across ${state.goals.length} goals, of ${money(totalTarget)} targeted. Contributions you add here are recorded against the goal immediately.</p></section>
  <section class="goal-grid">${cards}</section>`;
}

export function insights(state, ym) {
  const by = spentByCategory(state, ym);
  const top = CATEGORIES.map((c) => [c, by[c.id] || 0]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const max = Math.max(...HISTORY.map((h) => Math.max(h.income, h.spent)));
  const bars = HISTORY.map((h) => `
    <div class="chart-col"><div class="chart-bars">
      <span class="cb in" style="height:${Math.round((h.income / max) * 150)}px" title="Income ${money0(h.income)}"></span>
      <span class="cb out" style="height:${Math.round((h.spent / max) * 150)}px" title="Spent ${money0(h.spent)}"></span></div>
      <small>${h.month}</small><strong>${money0(h.income - h.spent)}</strong><em>kept</em></div>`).join('');
  const avgKept = Math.round(HISTORY.reduce((s, h) => s + (h.income - h.spent), 0) / HISTORY.length);
  return `<section class="page-head"><h1>Insights</h1>
    <p class="lede">Six months of the household, honestly. On average the Millers keep <strong>${money0(avgKept)}</strong> a month — income minus everything that went out, savings included as “kept”.</p></section>
  <article class="panel"><h2>Income vs spending, Jun – Nov 2026</h2>
    <div class="chart">${bars}</div>
    <p class="legend-inline"><span class="dot" style="background:#2f6b4f"></span> Income <span class="dot" style="background:#c2692e"></span> Spent — the number under each month is what was kept.</p></article>
  <section class="grid-2">
    <article class="panel"><h2>Biggest categories this month</h2>
      <ol class="top-list">${top.map(([c, v], i) => `<li><strong>${i + 1}. ${esc(c.name)}</strong><span>${money(v)}</span></li>`).join('')}</ol>
      <p class="insight">Housing is fixed, so the lever that actually moves a month is groceries: the four weekly shops came to ${money(by.groceries || 0)} against a ${money(state.budgets.groceries)} limit.</p></article>
    <article class="panel"><h2>Three habits doing the work</h2>
      <ul class="habits"><li><strong>Pay yourself first.</strong> $600 moves to savings on the 2nd, before any discretionary spending.</li>
      <li><strong>One list, four shops.</strong> Groceries are four planned weekly shops plus one top-up — no daily drifting.</li>
      <li><strong>Bills on one page.</strong> Every recurring cost is visible from the 1st, so “left to spend” is real.</li></ul>
      <p class="panel-link"><a href="#/budget">Check this month against the 50/30/20 rule →</a></p></article>
  </section>`;
}

// --- Financial health score ---------------------------------------------------
// Four parts, each 0–100, weighted: savings rate 30%, budget adherence 30%,
// bills settled 20%, emergency-fund cover 20%. Every part is computed from the
// same state the rest of the site shows, so the score can never drift from the numbers.
export function healthScore(state, ym) {
  const t = totals(state, ym);
  const by = spentByCategory(state, ym);
  const rateScore = t.income > 0 ? Math.min(100, Math.round(((t.saved / t.income) / 0.20) * 100)) : 0;
  const cats = CATEGORIES.filter((c) => (state.budgets[c.id] || 0) > 0);
  const inside = cats.filter((c) => (by[c.id] || 0) <= (state.budgets[c.id] || 0)).length;
  const adherence = cats.length ? Math.round((inside / cats.length) * 100) : 100;
  const billTotal = state.bills.reduce((s, b) => s + b.amount, 0) || 1;
  const billPaid = state.bills.filter((b) => b.paid).reduce((s, b) => s + b.amount, 0);
  const billsScore = Math.round((billPaid / billTotal) * 100);
  const ef = state.goals.find((g) => g.id === 'g1');
  const efScore = ef ? Math.round(Math.min(100, (ef.saved / ef.target) * 100)) : 0;
  const score = Math.round(rateScore * 0.30 + adherence * 0.30 + billsScore * 0.20 + efScore * 0.20);
  return { score, rateScore, adherence, billsScore, efScore };
}

export function healthStrip(state, ym) {
  const h = healthScore(state, ym);
  const f = forecastSeries(state);
  const verdict = h.score >= 80 ? 'Good shape' : h.score >= 60 ? 'Fair — a couple of leaks' : 'Needs attention';
  const parts = [
    ['Savings rate', h.rateScore], ['Budgets kept', h.adherence],
    ['Bills settled', h.billsScore], ['Emergency fund', h.efScore],
  ].map(([name, v]) => `<div class="health-part"><span>${name}</span><div class="bar ${v >= 85 ? 'ok' : v >= 55 ? 'warn' : 'over'}"><span style="width:${v}%"></span></div><strong>${v}</strong></div>`).join('');
  return `<section class="panel health">
    <div class="health-score"><span>Financial health</span><strong>${h.score}<small> / 100</small></strong><em>${verdict}</em></div>
    <div class="health-parts">${parts}</div>
    <p class="health-note">Next 30 days: the balance bottoms out at <strong>${money(f.low.amount)}</strong> on <strong>${esc(f.low.label)}</strong>, the last day before January's pay lands. <a href="#/forecast">See the full forecast →</a> · <a href="#/debt">Clear the debts in the Debt Lab →</a></p>
  </section>`;
}

// --- Debt Lab -----------------------------------------------------------------
// One monthly simulation, run twice. Every month: interest accrues on each balance,
// every debt gets its minimum, and whatever is left of the (fixed) monthly payment pool
// goes to one target debt — the smallest balance (snowball) or the highest APR (avalanche).
// When a debt dies its minimum stays in the pool, which is what makes the roll-over real.
export function simulatePayoff(debts, extra, strategy) {
  const pool0 = debts.reduce((s, d) => s + d.min, 0) + extra;
  const ds = debts.map((d) => ({ ...d }));
  let months = 0, totalInterest = 0;
  while (ds.some((d) => d.balance > 0.005) && months < 600) {
    months++;
    for (const d of ds) {
      if (d.balance > 0) { const i = (d.balance * d.apr) / 1200; totalInterest += i; d.balance += i; }
    }
    let pool = pool0;
    for (const d of ds) {
      if (d.balance > 0) { const p = Math.min(d.balance, d.min); d.balance -= p; pool -= p; }
    }
    const order = ds.filter((d) => d.balance > 0).sort((a, b) =>
      strategy === 'snowball' ? a.balance - b.balance || b.apr - a.apr : b.apr - a.apr || a.balance - b.balance);
    for (const d of order) {
      if (pool <= 0) break;
      const p = Math.min(pool, d.balance); d.balance -= p; pool -= p;
    }
  }
  const start = new Date(2026, 11, 1); // first payment: December 2026
  const free = new Date(start.getFullYear(), start.getMonth() + months - 1, 1);
  return {
    strategy, months, totalInterest,
    monthly: pool0,
    totalPaid: debts.reduce((s, d) => s + d.balance, 0) + totalInterest,
    freeLabel: free.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
  };
}

export function debtLab(state, extra = 150) {
  const totalDebt = DEBTS.reduce((s, d) => s + d.balance, 0);
  const totalMin = DEBTS.reduce((s, d) => s + d.min, 0);
  const snow = simulatePayoff(DEBTS, extra, 'snowball');
  const aval = simulatePayoff(DEBTS, extra, 'avalanche');
  const savedInterest = Math.max(0, snow.totalInterest - aval.totalInterest);
  const rows = [...DEBTS].sort((a, b) => b.apr - a.apr).map((d) => {
    const share = Math.round((d.balance / totalDebt) * 100);
    return `<tr><td><strong>${esc(d.name)}</strong><small class="tx-cat">${esc(d.type)}</small></td>
      <td class="tx-amt">${money(d.balance)}</td><td class="tx-amt">${d.apr.toFixed(2)}%</td>
      <td class="tx-amt">${money(d.min)}</td>
      <td><div class="bar ${d.apr >= 20 ? 'over' : d.apr >= 10 ? 'warn' : 'ok'}"><span style="width:${share}%"></span></div><small class="muted">${share}% of all debt</small></td></tr>`;
  }).join('');
  const cmp = (r, note) => `<article class="panel strategy ${r.strategy}">
    <h2>${r.strategy === 'snowball' ? 'Snowball — smallest balance first' : 'Avalanche — highest APR first'}</h2>
    <div class="strat-nums"><div><span>Debt-free</span><strong>${esc(r.freeLabel)}</strong></div>
    <div><span>Months</span><strong>${r.months}</strong></div>
    <div><span>Total interest</span><strong>${money(r.totalInterest)}</strong></div>
    <div><span>Total repaid</span><strong>${money(r.totalPaid)}</strong></div></div>
    <p class="muted">${note}</p></article>`;
  return `<section class="page-head"><h1>Debt Lab</h1>
    <p class="lede">The Millers owe <strong>${money(totalDebt)}</strong> across ${DEBTS.length} debts. Minimums alone come to <strong>${money(totalMin)} a month</strong>. Pick how the spare money attacks the pile — then drag the slider and watch both finish lines move. Interest is worked out monthly on what's actually owed; nothing here is a guess.</p></section>
  <section class="cards">
    <article class="card"><span>Total debt</span><strong>${money(totalDebt)}</strong><small>${DEBTS.length} debts, Nov 30 balances</small></article>
    <article class="card"><span>Minimums / month</span><strong>${money(totalMin)}</strong><small>the floor, before any extra</small></article>
    <article class="card"><span>Extra / month</span><strong id="debt-extra-readout">${money(extra)}</strong><small>on top of every minimum</small></article>
    <article class="card"><span>Avalanche saves</span><strong>${money(savedInterest)}</strong><small>vs snowball, at this extra amount</small></article>
  </section>
  <article class="panel"><h2>Every debt, dearest money first</h2>
    <table class="tx full debt-table"><thead><tr><th>Debt</th><th>Balance</th><th>APR</th><th>Min / mo</th><th>Share</th></tr></thead><tbody>${rows}</tbody></table></article>
  <article class="panel extra-panel"><h2>Monthly extra payment</h2>
    <div class="extra-row"><input type="range" id="debt-extra" min="0" max="500" step="25" value="${extra}" aria-label="Extra monthly payment in dollars">
    <strong id="debt-extra-label">${money(extra)} / month</strong></div>
    <p class="muted">Both plans below are recalculated with this amount the moment you let go of the slider. Total monthly debt payment: <strong>${money(totalMin + extra)}</strong>.</p></article>
  <section class="grid-2">
    ${cmp(snow, 'Quick wins: the store card dies first, which frees its minimum early and keeps motivation up — at the price of more interest overall.')}
    ${cmp(aval, 'The maths winner: the dearest money (29.99% APR) dies first, so less interest is ever charged.' + (savedInterest > 0 ? ` At this extra amount it costs ${money(savedInterest)} less than snowball.` : ''))}
  </section>
  <article class="panel"><h2>How to read this</h2><p class="insight">Either plan beats minimums-only by years, because a paid-off debt's minimum doesn't vanish — it rolls into the next target. The honest trade: snowball costs a little more interest and buys early proof that the plan works; avalanche is cheaper and slower to feel. Pick the one the household will still be following in month six.</p></article>`;
}

// --- Forecast -----------------------------------------------------------------
// The next 30 days (Dec 1–30, 2026), day by day. Starts from November's money left,
// then applies December's scheduled items on their real days: the two Dec 1 paychecks
// (the same day-1 income as November), every bill in Bills on its due day, the
// pay-yourself-first savings transfer on the 2nd, and an everyday-spending estimate —
// November's non-bill, non-savings spending spread evenly over the month.
export function forecastSeries(state) {
  const t = totals(state, '2026-11');
  const billsTotal = state.bills.reduce((s, b) => s + b.amount, 0);
  const dailyBurn = Math.round(((t.spent - billsTotal - t.saved) / 30) * 100) / 100;
  const payDay1 = monthTx(state, '2026-11').filter((x) => x.kind === 'income' && x.date === '2026-11-01')
    .reduce((s, x) => s + x.amount, 0);
  const events = new Map();
  const add = (day, amount, label) => {
    const e = events.get(day) || { amount: 0, labels: [] };
    e.amount += amount; if (label) e.labels.push(label); events.set(day, e);
  };
  add(1, payDay1, 'Paychecks — Alex & Sam');
  add(2, -t.saved, 'Transfer to savings');
  for (const b of state.bills) add(b.dueDay, -b.amount, b.name);
  const days = [];
  let bal = t.left, low = null;
  for (let d = 1; d <= 30; d++) {
    const e = events.get(d) || { amount: 0, labels: [] };
    bal = Math.round((bal + e.amount - dailyBurn) * 100) / 100;
    const label = new Date(2026, 11, d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const row = { day: d, label, balance: bal, event: e.amount, labels: e.labels };
    days.push(row);
    if (!low || bal < low.amount) low = { day: d, label: `Dec ${d}`, amount: bal };
  }
  return { days, low, start: t.left, dailyBurn, payDay1, end: days[days.length - 1].balance };
}

export function forecast(state) {
  const f = forecastSeries(state);
  const max = Math.max(...f.days.map((d) => d.balance));
  const min = Math.min(...f.days.map((d) => d.balance));
  const range = (max - Math.min(0, min)) || 1;
  const bars = f.days.map((d) => {
    const h = Math.max(6, Math.round(((d.balance - Math.min(0, min)) / range) * 140));
    const cls = d.day === f.low.day ? 'cb low' : d.event > 0 ? 'cb in' : 'cb fc';
    return `<div class="fc-col"><span class="${cls}" style="height:${h}px" title="Dec ${d.day}: ${money(d.balance)}${d.labels.length ? ' — ' + esc(d.labels.join(', ')) : ''}"></span><small>${d.day % 5 === 1 || d.day === 30 ? d.day : ''}</small></div>`;
  }).join('');
  const bigDays = f.days.filter((d) => d.labels.length).map((d) =>
    `<li><span class="cat-chip sm" style="--c:${d.event > 0 ? '#2f6b4f' : '#b23a48'}">${d.event > 0 ? '+' : '−'}</span>
     <div class="bill-main"><strong>${esc(d.labels.join(' · '))}</strong><small>Dec ${d.day} · balance after: ${money(d.balance)}</small></div>
     <strong class="${d.event < 0 ? 'neg' : ''}">${d.event > 0 ? '+' : '−'}${money(Math.abs(d.event))}</strong></li>`).join('');
  const cushion = f.low.amount - 500;
  return `<section class="page-head"><h1>30-day forecast</h1>
    <p class="lede">December, day by day, before it happens. It starts from November's <strong>${money(f.start)}</strong> left over, lands both paychecks on the 1st (<strong>${money(f.payDay1)}</strong>), pays every scheduled bill on its due day, moves ${money(totals(state, '2026-11').saved)} to savings on the 2nd, and spreads November's everyday spending — <strong>${money(f.dailyBurn)} a day</strong> — evenly across the month.</p></section>
  <section class="cards">
    <article class="card"><span>Starts Dec 1</span><strong>${money(f.start)}</strong><small>November's money left</small></article>
    <article class="card"><span>Lowest point</span><strong>${money(f.low.amount)}</strong><small>${esc(f.low.label)} — just before January's pay</small></article>
    <article class="card"><span>Everyday burn</span><strong>${money(f.dailyBurn)} / day</strong><small>Nov's non-bill spending ÷ 30</small></article>
    <article class="card"><span>Ends Dec 30</span><strong>${money(f.end)}</strong><small>after every December bill</small></article>
  </section>
  <article class="panel warn-panel"><h2>⚠ Lowest-balance warning</h2>
    <p>The balance bottoms out at <strong>${money(f.low.amount)}</strong> on <strong>${esc(f.low.label)}</strong> — the leanest moment of the month, after the last bills land and before January's paychecks. ${cushion > 0
      ? `That still leaves <strong>${money(cushion)}</strong> above the household's $500 safety line, so December is tight-but-safe — as long as everyday spending really does stay near ${money(f.dailyBurn)} a day. One unplanned $600 repair would break the line.`
      : `That is <strong>below</strong> the household's $500 safety line — December needs a trim or a moved payment before it starts.`}</p></article>
  <article class="panel"><h2>Balance by day — December 2026</h2>
    <div class="fc-chart">${bars}</div>
    <p class="legend-inline"><span class="dot" style="background:#2f6b4f"></span> Payday <span class="dot" style="background:#7ba889"></span> Ordinary day <span class="dot" style="background:#b23a48"></span> Lowest day (Dec ${f.low.day}) — hover any bar for its exact balance and what moved.</p></article>
  <article class="panel"><h2>Scheduled money in &amp; out</h2><ul class="bills">${bigDays}</ul>
    <p class="insight">Why the low point lands where it does: rent and both paychecks arrive on the 1st, so December never dips at the start — it drains slowly on everyday spending and the last two bills (insurance + swimming, Dec 30) take it to its floor the day before January's pay.</p></article>`;
}
