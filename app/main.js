// HomeLedger app: hash router + state. State persists to localStorage; the seed in data.js is
// only the first-run default. Every control on every page works: month switching, adding and
// deleting transactions, editing budget limits, marking bills paid, contributing to goals,
// filtering the transaction list and exporting a CSV of the visible month.
//
// Routes:  #/  #/budget  #/transactions  #/bills  #/goals  #/debt  #/forecast  #/insights
// window.__shotReady flips true once a page has rendered, so screenshot tooling knows when
// the page is on screen.

import { CATEGORIES, seedState } from './data.js';
import * as V from './views.js';

const KEY = 'homeledger-v1';
const app = document.getElementById('app');

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const s = JSON.parse(raw); if (s && Array.isArray(s.transactions)) return s; }
  } catch { /* corrupted storage falls through to the seed */ }
  return seedState();
}
let state = load();
const save = () => localStorage.setItem(KEY, JSON.stringify(state));

// The viewed month. The sample household lives in November 2026; navigation is clamped to
// the months that have (or could gain) transactions, Jun 2026 – Dec 2026.
let ym = '2026-11';
const MONTHS = ['2026-06', '2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'];
const monthLabel = (v) => {
  const [y, m] = v.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
};
let filter = { cat: 'all', q: '' };
let debtExtra = 150; // Debt Lab slider state (USD/month on top of the minimums)

function sideSummary() {
  const t = V.totals(state, ym);
  document.getElementById('month-label').textContent = monthLabel(ym);
  document.getElementById('side-summary').innerHTML =
    `<span>${monthLabel(ym)}</span><strong>${V.money(t.left)} left</strong>
     <small>${V.money(t.income)} in · ${V.money(t.spent)} out</small>
     <a href="#/transactions">Review the month →</a>`;
}

function render() {
  window.__shotReady = false;
  const route = (location.hash.replace(/^#\/?/, '') || '').split('?')[0];
  const page = ['budget', 'transactions', 'bills', 'goals', 'insights', 'debt', 'forecast'].includes(route) ? route : 'dashboard';
  document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('active', a.dataset.nav === page));
  document.title = (page === 'dashboard' ? 'HomeLedger — Household Budget'
    : `${page[0].toUpperCase() + page.slice(1)} · HomeLedger`);
  if (page === 'dashboard') app.innerHTML = V.dashboard(state, ym, monthLabel(ym));
  if (page === 'budget') app.innerHTML = V.budget(state, ym);
  if (page === 'transactions') app.innerHTML = V.transactions(state, ym, filter);
  if (page === 'bills') app.innerHTML = V.bills(state, ym);
  if (page === 'goals') app.innerHTML = V.goals(state);
  if (page === 'debt') app.innerHTML = V.debtLab(state, debtExtra);
  if (page === 'forecast') app.innerHTML = V.forecast(state);
  if (page === 'insights') app.innerHTML = V.insights(state, ym);
  sideSummary();
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

function shiftMonth(dir) {
  const i = MONTHS.indexOf(ym);
  const next = MONTHS[Math.min(MONTHS.length - 1, Math.max(0, i + dir))];
  if (next !== ym) { ym = next; render(); }
}

function exportCsv() {
  const rows = [['date', 'type', 'category', 'description', 'amount_usd']];
  for (const t of V.monthTx(state, ym).sort((a, b) => a.date.localeCompare(b.date))) {
    const c = CATEGORIES.find((x) => x.id === t.category);
    rows.push([t.date, t.kind, c ? c.name : t.category, `"${String(t.note).replace(/"/g, '""')}"`, t.amount.toFixed(2)]);
  }
  const blob = new Blob([rows.map((r) => r.join(',')).join('\n')], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `homeledger-${ym}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

// --- controls ---------------------------------------------------------------

document.getElementById('month-prev').addEventListener('click', () => shiftMonth(-1));
document.getElementById('month-next').addEventListener('click', () => shiftMonth(1));
document.getElementById('export-btn').addEventListener('click', exportCsv);

const dialog = document.getElementById('tx-dialog');
const form = document.getElementById('tx-form');
const catSelect = document.getElementById('tx-category');
catSelect.innerHTML = CATEGORIES.map((c) => `<option value="${c.id}">${c.name}</option>`).join('');

document.getElementById('quick-add').addEventListener('click', () => {
  form.reset();
  document.getElementById('tx-date').value = `${ym}-15` <= '2026-11-29' ? `${ym}-15` : `${ym}-01`;
  dialog.showModal();
});
document.getElementById('tx-cancel').addEventListener('click', () => dialog.close());
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const amount = Number(document.getElementById('tx-amount').value);
  const note = document.getElementById('tx-note').value.trim();
  const date = document.getElementById('tx-date').value;
  if (!amount || !note || !date) return;
  state.transactions.push({
    id: 'tx-' + Date.now().toString(36),
    kind: document.getElementById('tx-kind').value,
    category: catSelect.value, date, amount, note,
  });
  save(); dialog.close(); render();
});

// One delegated listener for everything the views render.
document.addEventListener('change', (e) => {
  const limit = e.target.closest('[data-budget-input]');
  if (limit) {
    const v = Math.max(0, Number(limit.value) || 0);
    state.budgets[limit.dataset.budgetInput] = v;
    save(); render();
    return;
  }
  if (e.target.id === 'filter-cat') { filter.cat = e.target.value; render(); }
  if (e.target.id === 'debt-extra') { debtExtra = Number(e.target.value) || 0; render(); }
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'debt-extra') {
    // Live label while dragging; the full recalculation renders on release ('change').
    debtExtra = Number(e.target.value) || 0;
    const label = document.getElementById('debt-extra-label');
    if (label) label.textContent = V.money(debtExtra) + ' / month';
    const readout = document.getElementById('debt-extra-readout');
    if (readout) readout.textContent = V.money(debtExtra);
  }
  if (e.target.id === 'filter-q') {
    filter.q = e.target.value;
    const pos = e.target.selectionStart;
    render();
    const q = document.getElementById('filter-q');
    if (q) { q.focus(); q.setSelectionRange(pos, pos); }
  }
});
document.addEventListener('click', (e) => {
  const del = e.target.closest('[data-delete-tx]');
  if (del) {
    state.transactions = state.transactions.filter((t) => t.id !== del.dataset.deleteTx);
    save(); render();
    return;
  }
  const bill = e.target.closest('[data-toggle-bill]');
  if (bill) {
    const b = state.bills.find((x) => x.id === bill.dataset.toggleBill);
    if (b) { b.paid = !b.paid; save(); render(); }
  }
});
document.addEventListener('submit', (e) => {
  const gf = e.target.closest('[data-goal-form]');
  if (gf) {
    e.preventDefault();
    const input = gf.querySelector('input');
    const v = Number(input.value) || 0;
    const g = state.goals.find((x) => x.id === gf.dataset.goalForm);
    if (g && v > 0) { g.saved = Math.min(g.target, g.saved + v); save(); render(); }
  }
});

// A way back to the sample month, in the console and the footer of the data file:
// localStorage.removeItem('homeledger-v1') then reload.
window.addEventListener('hashchange', render);
render();
