// HomeLedger views: pure render functions from state -> HTML strings. Charts are inline SVG
// drawn from the same numbers the tables show, so the pictures can never disagree with the text.

import { CATEGORIES, categoryById, HISTORY } from './data.js';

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
