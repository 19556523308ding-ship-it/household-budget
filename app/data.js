// HomeLedger seed data: one realistic household month (the Millers, November 2026) plus the
// surrounding months the Insights view compares against. Everything is editable in the app;
// state is persisted to localStorage by main.js and this seed is only the first-run default.

export const CATEGORIES = [
  { id: 'housing',     name: 'Housing',     icon: '⌂',  group: 'need', color: '#2f6b4f' },
  { id: 'groceries',   name: 'Groceries',   icon: '✿',  group: 'need', color: '#5b8c3e' },
  { id: 'utilities',   name: 'Utilities',   icon: '⚡',  group: 'need', color: '#b8860b' },
  { id: 'transport',   name: 'Transport',   icon: '➤',  group: 'need', color: '#3e6b8c' },
  { id: 'health',      name: 'Health',      icon: '✚',  group: 'need', color: '#a34a5e' },
  { id: 'kids',        name: 'Kids & School', icon: '✎', group: 'need', color: '#7a5ba3' },
  { id: 'dining',      name: 'Dining Out',  icon: '☕',  group: 'want', color: '#c2692e' },
  { id: 'fun',         name: 'Entertainment', icon: '♪', group: 'want', color: '#2e8c7a' },
  { id: 'shopping',    name: 'Shopping',    icon: '✂',  group: 'want', color: '#8c3e6b' },
  { id: 'travel',      name: 'Travel',      icon: '✈',  group: 'want', color: '#3e7a8c' },
  { id: 'savings',     name: 'Savings',     icon: '⬢',  group: 'save', color: '#274e13' },
  { id: 'other',       name: 'Other',       icon: '•',  group: 'need', color: '#666f66' },
];

export const categoryById = (id) => CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1];

// Monthly spending limits the household set for November 2026 (USD).
export const SEED_BUDGETS = {
  housing: 1650, groceries: 720, utilities: 260, transport: 320, health: 180,
  kids: 240, dining: 220, fun: 160, shopping: 260, travel: 150, savings: 600, other: 90,
};

// t: type (expense|income), c: category id, d: day of month, a: amount USD, n: note
const NOV = [
  { t: 'income',  c: 'other',     d: 1,  a: 2480, n: 'Paycheck — Alex (City Library)' },
  { t: 'income',  c: 'other',     d: 1,  a: 2310, n: 'Paycheck — Sam (Northwind Studio)' },
  { t: 'income',  c: 'other',     d: 14, a: 320,  n: 'Freelance illustration — Sam' },
  { t: 'income',  c: 'other',     d: 21, a: 85,   n: 'Sold the old stroller' },
  { t: 'expense', c: 'housing',   d: 1,  a: 1650, n: 'Rent — Maple Street apartment' },
  { t: 'expense', c: 'savings',   d: 2,  a: 600,  n: 'Transfer to savings (pay yourself first)' },
  { t: 'expense', c: 'groceries', d: 2,  a: 148.32, n: 'Weekly shop — GreenMart' },
  { t: 'expense', c: 'utilities', d: 3,  a: 96.40,  n: 'Electricity bill' },
  { t: 'expense', c: 'transport', d: 3,  a: 58.00,  n: 'Fuel — the wagon' },
  { t: 'expense', c: 'kids',      d: 4,  a: 120.00, n: 'School meals — Mia & Leo' },
  { t: 'expense', c: 'groceries', d: 6,  a: 132.75, n: 'Weekly shop — GreenMart' },
  { t: 'expense', c: 'dining',    d: 7,  a: 64.20,  n: 'Pizza night with the cousins' },
  { t: 'expense', c: 'fun',       d: 8,  a: 15.99,  n: 'Streaming — film club' },
  { t: 'expense', c: 'health',    d: 9,  a: 42.50,  n: 'Pharmacy — prescriptions' },
  { t: 'expense', c: 'utilities', d: 10, a: 54.99,  n: 'Internet — Fibre 300' },
  { t: 'expense', c: 'shopping',  d: 11, a: 89.95,  n: 'Winter boots for Leo' },
  { t: 'expense', c: 'groceries', d: 13, a: 156.10, n: 'Weekly shop — Farmers market + GreenMart' },
  { t: 'expense', c: 'transport', d: 14, a: 120.00, n: 'Monthly transit passes ×2' },
  { t: 'expense', c: 'utilities', d: 15, a: 38.25,  n: 'Water & waste' },
  { t: 'expense', c: 'dining',    d: 15, a: 48.60,  n: 'Ramen bar — date night' },
  { t: 'expense', c: 'kids',      d: 16, a: 75.00,  n: 'Swimming lessons — Mia' },
  { t: 'expense', c: 'health',    d: 17, a: 95.00,  n: 'Dentist — check-up & clean' },
  { t: 'expense', c: 'groceries', d: 20, a: 141.48, n: 'Weekly shop — GreenMart' },
  { t: 'expense', c: 'fun',       d: 21, a: 36.00,  n: 'Cinema — family matinee' },
  { t: 'expense', c: 'shopping',  d: 22, a: 124.30, n: 'Household bits — storage boxes, bulbs' },
  { t: 'expense', c: 'transport', d: 23, a: 52.40,  n: 'Fuel — the wagon' },
  { t: 'expense', c: 'utilities', d: 24, a: 44.00,  n: 'Mobile phones ×2' },
  { t: 'expense', c: 'groceries', d: 25, a: 96.20,  n: 'Top-up shop — bakery & dairy' },
  { t: 'expense', c: 'dining',    d: 26, a: 39.80,  n: 'Coffee & cake — Sam with Priya' },
  { t: 'expense', c: 'other',     d: 26, a: 25.00,  n: 'Gift — neighbour’s new baby' },
  { t: 'expense', c: 'kids',      d: 27, a: 32.99,  n: 'School supplies & art paper' },
];

export function seedState() {
  let n = 0;
  const transactions = NOV.map((x) => ({
    id: 'seed-' + (++n),
    kind: x.t, category: x.c,
    date: `2026-11-${String(x.d).padStart(2, '0')}`,
    amount: x.a, note: x.n,
  }));
  return {
    budgets: { ...SEED_BUDGETS },
    transactions,
    bills: [
      { id: 'b1', name: 'Rent — Maple Street', category: 'housing',   amount: 1650, dueDay: 1,  paid: true },
      { id: 'b2', name: 'Electricity',         category: 'utilities', amount: 96.40, dueDay: 3,  paid: true },
      { id: 'b3', name: 'Internet — Fibre 300', category: 'utilities', amount: 54.99, dueDay: 10, paid: true },
      { id: 'b4', name: 'Water & waste',       category: 'utilities', amount: 38.25, dueDay: 15, paid: true },
      { id: 'b5', name: 'Mobile phones ×2',    category: 'utilities', amount: 44.00, dueDay: 24, paid: true },
      { id: 'b6', name: 'Home insurance',      category: 'housing',   amount: 61.50, dueDay: 30, paid: false },
      { id: 'b7', name: 'Swimming lessons — Mia', category: 'kids',   amount: 75.00, dueDay: 30, paid: false },
      { id: 'b8', name: 'Streaming — film club', category: 'fun',     amount: 15.99, dueDay: 8,  paid: true },
    ],
    goals: [
      { id: 'g1', name: 'Emergency fund', target: 10000, saved: 7350, note: 'Goal: 3 months of core expenses. Auto-transfer on the 2nd.' },
      { id: 'g2', name: 'Spring trip to the coast', target: 1800, saved: 940, note: 'Train + 4 nights. Book by February to keep it under target.' },
      { id: 'g3', name: 'Replace the sofa', target: 1200, saved: 310, note: 'The current one has survived two kids and one cat.' },
    ],
  };
}

// The household's debts (balances at the end of November 2026). These sit outside the
// monthly transaction ledger — November's $5,195 in / $4,198.22 out already happened; the
// Debt Lab works out how to clear what is still owed from December onward.
// apr: annual percentage rate. min: the minimum monthly payment in USD.
export const DEBTS = [
  { id: 'd1', name: 'Store card — HomeMart', type: 'Credit card', balance: 1150, apr: 29.99, min: 35 },
  { id: 'd2', name: 'Consolidation loan — Northbank', type: 'Loan', balance: 1600, apr: 8.90, min: 64 },
  { id: 'd3', name: 'Visa — everyday card', type: 'Credit card', balance: 2840, apr: 24.99, min: 71 },
  { id: 'd4', name: 'Airline card — the coast trip', type: 'Credit card', balance: 4200, apr: 22.99, min: 105 },
  { id: 'd5', name: 'Car loan — the wagon', type: 'Loan', balance: 9200, apr: 6.90, min: 286 },
];

// Six months of totals for the Insights comparison chart (Jun–Nov 2026, USD).
export const HISTORY = [
  { month: 'Jun', income: 5110, spent: 4380 },
  { month: 'Jul', income: 5110, spent: 4715 },
  { month: 'Aug', income: 5430, spent: 5020 },
  { month: 'Sep', income: 5195, spent: 4490 },
  { month: 'Oct', income: 5195, spent: 4610 },
  { month: 'Nov', income: 5195, spent: 4198 },
];
