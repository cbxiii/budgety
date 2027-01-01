import type { ReactNode } from "react";
import {
  Landmark,
  PiggyBank,
  ArrowLeftRight,
  House,
  ShoppingBasket,
  Bus,
  Coffee,
  Music,
  Briefcase,
} from "lucide-react";
import type { Data } from "@/modules/ledger/workspace";
import { usd } from "@/lib/usd";
import BalanceChartPro from "@/components/ui/balance-chart";
const symbols = [House, ShoppingBasket, Bus, Coffee, Music, Briefcase];
const colors = [
  "#ac98ec",
  "#61c69e",
  "#f8b162",
  "#f09498",
  "#80afe9",
  "#69bfa0",
];
export function Overview({
  summary,
  budget,
  transactions,
  worth,
  accounts,
  tip,
}: Record<
  "summary" | "budget" | "transactions" | "worth" | "accounts" | "tip",
  ReactNode
>) {
  return (
    <>
      <div className="ledger-main">
        {summary}
        {transactions}
        {budget}
      </div>
      <div className="ledger-side">
        {accounts}
        {worth}
        {tip}
      </div>
    </>
  );
}
function CashFlow({ income, spent }: { income: number; spent: number }) {
  if (income <= spent || income <= 0) {
    return null;
  }
  return (
    <p className="cash-flow">
      Income exceeded spending by <b>{usd(income - spent)}</b> this month.
    </p>
  );
}

export function MonthlySummary({
  remaining,
  planned,
  spent,
  income,
  overview,
}: {
  remaining: number;
  planned: number;
  spent: number;
  income: number;
  overview?: boolean;
}) {
  return (
    <article className={overview ? "plan-total" : "summary"}>
      {overview ? (
        <>
          <b className="plan-amount">{usd(Math.abs(remaining))}</b>
          <h2>
            {remaining < 0
              ? "Over plan this month"
              : "Left in your plan this month"}
          </h2>
          <CashFlow income={income} spent={spent} />
        </>
      ) : (
        <>
          <h2>Budget remaining</h2>
          <b>{usd(remaining)}</b>
        </>
      )}

      <details>
        <summary>How it’s calculated</summary>
        We subtract spending after refunds from your category limits.
      </details>
      <section>
        <div>
          Planned<h2>{usd(planned)}</h2>
        </div>
        <div>
          Spent<h2>{usd(spent)}</h2>
        </div>
        <div>
          Income<h2>{usd(income)}</h2>
        </div>
      </section>
    </article>
  );
}
export function Transactions({
  current,
  entries,
  categories,
  onSelect,
  onViewAll,
  children,
}: {
  current: Data["entries"];
  entries: Data["entries"];
  categories: string[];
  onSelect: (index: number) => void;
  onViewAll?: () => void;
  children?: ReactNode;
}) {
  return (
    <article>
      <section>
        <h2>{onViewAll ? "Recent transactions" : "Activity"}</h2>
        {onViewAll && <button onClick={onViewAll}>View all →</button>}
      </section>
      {children}
      {current.slice(0, onViewAll ? 5 : undefined).map((e) => {
        const Icon = symbols[e.category] ?? ArrowLeftRight;
        return (
          <button
            className="line"
            key={e.id}
            disabled={e.type === "Adjustment"}
            onClick={() => onSelect(entries.indexOf(e))}
          >
            <i
              style={{
                background: (colors[e.category] ?? colors[0]) + "35",
              }}
            >
              <Icon size={19} />
            </i>
            <div>
              {e.name}
              <small>
                {e.type === "Transfer"
                  ? "Transfer"
                  : (categories[e.category] ?? e.type)}{" "}
                ·{" "}
                {new Date(e.date + "T12:00").toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })}
              </small>
            </div>
            <span
              style={{
                color: ["Income", "Refund"].includes(e.type)
                  ? "var(--income, #087554)"
                  : "",
              }}
            >
              {e.type === "Expense" ? "−" : e.type === "Transfer" ? "" : "+"}
              {usd(e.amount)}
            </span>
          </button>
        );
      })}
    </article>
  );
}
export function NetWorth({ total }: { total: number }) {
  return (
    <article className="worth-total">
      <h2>Net worth</h2>
      <b>{usd(total)}</b>
    </article>
  );
}

export function NetWorthReport({
  total,
  history,
  income,
  spent,
  net,
}: {
  total: number;
  history: { date: string; label: string; cents: number }[];
  income: number;
  spent: number;
  net: number;
}) {
  return (
    <article className="hero">
      <h2>Net worth</h2>
      <b>{usd(total)}</b>
      <BalanceChartPro series={history} className="mx-auto my-4" />
      <section>
        {["Income", "Spending", "Net cash flow"].map((label, i) => (
          <div key={label}>
            {label}
            <h2>{usd([income, spent, net][i])}</h2>
          </div>
        ))}
      </section>
    </article>
  );
}
export function Accounts({
  accounts,
  balances,
  onAdd,
  children,
}: {
  accounts: Data["accounts"];
  balances: number[];
  onAdd?: () => void;
  children?: ReactNode;
}) {
  return (
    <article>
      <section>
        <h2>Accounts</h2>
        {onAdd && (
          <button onClick={onAdd}>
            {accounts.length ? "+ Add account" : "Add your first account"}
          </button>
        )}
      </section>
      {!accounts.length && <p>No accounts yet.</p>}
      {accounts.map((a, i) => (
        <section className="line" key={i}>
          <i>{i === 1 ? <PiggyBank size={19} /> : <Landmark size={19} />}</i>
          {a.name}
          <span>{usd(balances[i])}</span>
        </section>
      ))}
      {children}
    </article>
  );
}

export function BudgetTip({
  message,
  onDismiss,
}: {
  message: string;
  onDismiss: () => void;
}) {
  return (
    <article className="tip">
      <h2>Budget tip</h2>
      <p>{message}</p>
      <button onClick={onDismiss}>Dismiss</button>
    </article>
  );
}

export function MonthlyBudget({
  plan,
  spent,
  categories,
  onEdit,
  onCategory,
  remaining,
  children,
}: {
  plan: number[];
  spent: number[];
  categories: string[];
  onEdit?: () => void;
  onCategory: (i: number) => void;
  remaining?: number;
  children?: ReactNode;
}) {
  return (
    <article>
      <section>
        <h2>Monthly budget</h2>
        {onEdit && <button onClick={onEdit}>Edit limits</button>}
      </section>
      {remaining !== undefined && <p>{usd(remaining)} remaining</p>}
      {!plan.length && <p>No spending categories yet.</p>}
      {plan.map((limit, i) => {
        const Icon = symbols[i % symbols.length];
        return (
          <button
            className="limit"
            key={i}
            aria-label={
              categories[i] +
              ", " +
              usd(spent[i]) +
              " spent of " +
              usd(limit) +
              ". View transactions"
            }
            onClick={() => onCategory(i)}
          >
            <span className="limit-row">
              <i style={{ background: colors[i % colors.length] + "35" }}>
                <Icon size={18} />
              </i>
              {categories[i]}
              <span>
                {spent[i] > limit && <em>{usd(spent[i] - limit)} over</em>}
                {usd(spent[i])} spent of {usd(limit)}
              </span>
            </span>
            <span className="track">
              <span
                style={{
                  width:
                    Math.max(
                      0,
                      Math.min(100, (100 * spent[i]) / (limit || 1)),
                    ) + "%",
                  background:
                    spent[i] > limit ? "#dc5555" : colors[i % colors.length],
                }}
              />
            </span>
          </button>
        );
      })}
      {children}
    </article>
  );
}
