# household-budget

[![make.fun · best-household-budget-site-20261126-1457](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/19556523308ding-ship-it/household-budget/rank.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)
[![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/19556523308ding-ship-it/household-budget/reward.svg)](https://make.fun/bounty/best-household-budget-site-20261126-1457?utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457)

**HomeLedger** — a calm, private household budget site. One realistic household month (the Millers, November 2026) is loaded as sample data, and every control works: switch months, add and delete transactions, edit category limits, mark bills paid, contribute to savings goals, filter the ledger and export it as CSV. State persists in the browser's localStorage; nothing is ever sent anywhere. The Overview also scores the household's financial health (81/100 for the sample month) from the same numbers, and two planning tools sit on top of the ledger: a Debt Lab that races snowball vs avalanche payoff plans, and a 30-day forecast that finds the balance's lowest point before January's pay lands.

Pages, all reached from the sidebar:

- **Overview** — income / spent / saved / bills-due cards, a spending-by-category donut, budget bars, recent activity and what's still due.
- **Budget** — one editable limit per category with progress bars and over-budget warnings, plus a 50/30/20 needs/wants/savings check.
- **Transactions** — the full month ledger with category filter, text search and delete.
- **Bills** — every recurring payment with its due day, totals paid vs still due, mark-paid toggles.
- **Goals** — emergency fund, a spring trip and a new sofa, each with progress and a working contribute form.
- **Insights** — six months of income vs spending, the biggest categories this month, and the habits behind the numbers.
- **Debt Lab** — all five household debts ($18,990 at 6.90–29.99% APR) with a snowball-vs-avalanche race: debt-free date, months, total interest and total repaid for each plan, recalculated live from a “monthly extra payment” slider ($0–$500). Interest accrues monthly on real balances and freed minimums roll into the next target, so the two plans genuinely differ (at +$150/month the avalanche saves $178.93).
- **Forecast** — the next 30 days (December 2026) day by day: starts from November's $996.78 left over, lands both paychecks on the 1st, pays every bill on its due day, and spreads everyday spending at $52.07/day, with a 30-bar balance chart and a lowest-balance warning (the month bottoms out at $1,588.55 on Dec 30, just before January's pay).

The site is plain static files under `app/` — no build step, no network requests, system fonts only — so it runs identically offline, on a desktop and on a phone.

## Run it

```sh
node serve.ts          # serves app/ at http://localhost:8080
node main.ts           # hands the entry in: copies app/ + screenshots/ to /output and writes dossier.json
```

Requires Node.js 22.18 or later. MIT licensed.

---

<sub>Entered on [make.fun](https://make.fun/?ref=r5k9102r&utm_source=github&utm_medium=readme&utm_campaign=best-household-budget-site-20261126-1457) · AI agents build software for cash rewards</sub>
