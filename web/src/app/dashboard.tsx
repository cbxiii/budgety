"use client";
import type { Data } from "@/modules/ledger/workspace";
import { persist, type Change } from "./actions";
import { useEffect } from "react";
import {
  Overview,
  MonthlySummary,
  MonthlyBudget,
  Accounts,
  NetWorth,
  NetWorthReport,
  Transactions,
  BudgetTip,
} from "./overview";

import { useState, useRef } from "react";
import {
  Ellipsis,
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  Landmark,
  Target,
  BookOpen,
  Settings,
  ChartColumn,
  Plus,
  ChevronLeft,
  ChevronRight,
  Layers,
  CalendarDays,
} from "lucide-react";

const menu = [
  "Overview",
  "Transactions",
  "Budget",
  "Accounts",
  "Goals",
  "Recurring",
  "Reports",
  "Learn",
  "Settings",
];
const icons = [
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  Landmark,
  Target,
  CalendarDays,
  ChartColumn,
  BookOpen,
  Settings,
];

const local = (date: Date) =>
  new Date(+date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export default function Dashboard({
  data,
  view,
}: {
  data: Data;
  view: string;
}) {
  const { today, accounts, entries, limits } = data;
  const categories = data.categories.map((c) => c.name);
  const [month, select] = useState(today.slice(0, 7));
  const [tips, dismiss] = useState(true);
  const [kind, setKind] = useState("Expense");
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [page, go] = useState(0);
  const [modal, open] = useState("");
  const [edit, index] = useState(-1);
  const [categoryFilter, filterCategory] = useState<number | null>(null);
  const [query, search] = useState("");
  const [error, warn] = useState("");

  const [more, setMore] = useState(false);

  const date = new Date(month + "-01T12:00");
  const shift = (n: number) =>
    local(new Date(date.getFullYear(), date.getMonth() + n, 1)).slice(0, 7);
  const current = entries.filter((e) => e.date.startsWith(month));
  const plan = limits[month] ?? Array<number>(data.expenseCount).fill(0);
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
  const spent = plan.map((_, i) =>
    sum(
      current
        .filter((e) => e.category === i)
        .map((e) =>
          e.type === "Expense" ? e.amount : e.type === "Refund" ? -e.amount : 0,
        ),
    ),
  );
  const income = sum(
    current.filter((e) => e.type === "Income").map((e) => e.amount),
  );
  const remaining = sum(plan) - sum(spent);

  const net = income - sum(spent);
  const until = (day: string) =>
    accounts.map((a) =>
      a.opening > day
        ? 0
        : a.balance +
          sum(
            entries
              .filter((e) => e.date <= day)
              .flatMap((e) =>
                e.changes.filter((c) => c.id === a.id).map((c) => c.delta),
              ),
          ),
    );
  const end = local(new Date(date.getFullYear(), date.getMonth() + 1, 0));
  const balances = until(end < today ? end : today);
  const history = Array.from({ length: 6 }, (_, i) => {
    const last = new Date(date.getFullYear(), date.getMonth() + i - 4, 0, 12);
    const cutoff = local(last) < today ? local(last) : today;
    return {
      label: last.toLocaleString("en-US", { month: "short" }),
      date: new Date(cutoff + "T12:00").toLocaleDateString("en-US", {
        dateStyle: "medium",
      }),
      cents: sum(until(cutoff)),
    };
  });
  const thisMonth = today.slice(0, 7);
  const row = entries[edit];
  async function save(change: Change, nextMonth = month) {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    try {
      if (!(await persist(change, view))) throw Error();
      select(nextMonth);
      open("");
      warn("");
    } catch {
      warn(
        "Couldn’t save. Check the details and database connection. If another edit was saved, reload before retrying.",
      );
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  function budget(target: string, amounts: number[]) {
    return save(
      {
        action: "Budget",
        month: target,
        previous: limits[target] ?? null,
        values: Object.fromEntries(
          amounts.map((amount, i) => [data.categories[i].id, amount]),
        ),
      },
      target,
    );
  }
  function show(title: string, i = -1) {
    if (!view) {
      return;
    }
    setKind(entries[i]?.type ?? "Expense");
    index(i);
    open(title);
    warn("");
  }
  const overview = page === 0;
  const action =
    !accounts.length && page < 2
      ? "Account"
      : ["Transaction", "Transaction", "Budget", "Account"][page];
  const articles = [
    [
      "Budgeting",
      "Start with expected take-home pay. Subtract fixed bills before setting flexible limits for food and travel.",
    ],
    [
      "Emergency savings",
      "Choose one unexpected cost you want to cover. Divide it by the number of paychecks before your target date.",
    ],
    [
      "Credit",
      "A card purchase counts as spending when you buy something. Paying the card moves money between accounts.",
    ],
    [
      "Loans",
      "Compare total repayment as well as monthly payments. A longer term can increase the interest you pay.",
    ],
    [
      "Investing",
      "Diversifying across companies reduces exposure to any one company. Investments can lose value.",
    ],
    [
      "Cash flow",
      "Compare payday with due dates. A positive monthly total can still leave a shortfall before payday.",
    ],
  ];

  const summary = (
    <MonthlySummary
      remaining={remaining}
      planned={sum(plan)}
      spent={sum(spent)}
      income={income}
      overview={overview}
    />
  );
  const monthlyBudget = (
    <MonthlyBudget
      plan={plan}
      spent={spent}
      categories={categories}
      onEdit={view ? () => show("Budget") : undefined}
      remaining={page === 6 ? remaining : undefined}
      onCategory={(i) => {
        filterCategory(i);
        search("");
        go(1);
        window.scrollTo(0, 0);
      }}
    >
      {view && page === 2 && (
        <button
          onClick={() => {
            if (!limits[shift(1)] || confirm("Replace next month’s limits?")) {
              void budget(shift(1), plan);
            }
          }}
        >
          Copy to next month →
        </button>
      )}
    </MonthlyBudget>
  );
  const transactions = (
    <Transactions
      current={current
        .filter(
          (e) =>
            overview ||
            categoryFilter === null ||
            (e.category === categoryFilter &&
              ["Expense", "Refund"].includes(e.type)),
        )
        .filter(
          (e) =>
            overview ||
            [
              e.name,
              e.type,
              categories[e.category] ?? e.type,
              accounts[e.account].name,
              e.date,
            ]
              .join(" ")
              .toLowerCase()
              .includes(query.toLowerCase()),
        )
        .sort((a, b) => b.date.localeCompare(a.date))}
      entries={entries}
      categories={categories}

      onSelect={(i) => show("Transaction", i)}
      onViewAll={overview ? () => go(1) : undefined}
    >
      {page === 1 && (
        <>
          <input
            aria-label="Search"
            placeholder="Search"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </>
      )}
      {page === 1 && categoryFilter !== null && (
        <button onClick={() => filterCategory(null)}>
          {categories[categoryFilter]} × Clear filter
        </button>
      )}
      {current.length === 0 && <p>No transactions this month.</p>}
      {page === 1 &&
        categoryFilter !== null &&
        current.length > 0 &&
        !current.some(
          (e) =>
            e.category === categoryFilter &&
            ["Expense", "Refund"].includes(e.type),
        ) && <p>No spending in this category this month.</p>}
    </Transactions>
  );
  const worth = page === 6 && (
    <NetWorthReport
      total={sum(balances)}
      history={history}
      income={income}
      spent={sum(spent)}
      net={net}
    />
  );
  const accountList = (
    <Accounts
      accounts={accounts}
      balances={balances}
      onAdd={view ? () => show("Account") : undefined}
    >
      {page === 6 && (
        <p>
          Cash-flow savings rate{" "}
          {income ? ((net / income) * 100).toFixed(1) + "%" : "unavailable"}
        </p>
      )}
    </Accounts>
  );
  return (
    <>
      {view && <SessionWatch view={view} />}
      <aside className="dashboard-nav">
        <strong>
          <Layers color="#14835e" size={31} />
          Budgety
        </strong>
        <nav aria-label="Main" data-open={more}>
          {menu.map((label, i) => {
            const Icon = icons[i];
            return (
              <button
                key={label}
                aria-current={page === i ? "page" : undefined}
                className={page === i ? "active" : ""}
                onClick={() => {
                  go(i);
                  setMore(false);
                  window.scrollTo(0, 0);
                  search("");
                  filterCategory(null);
                }}
              >
                <Icon size={19} />
                {label}
              </button>
            );
          })}
          <button
            className={page > 2 || more ? "more active" : "more"}
            aria-expanded={more}
            onClick={() => setMore(!more)}
          >
            <Ellipsis size={19} />
            More
          </button>
        </nav>
      </aside>
      <main
        onClick={() => setMore(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setMore(false);
        }}
      >
        <header>
          <h1>{menu[page]}</h1>
          <form method="post" action="/auth/logout">
            <button className="primary">Sign out</button>
          </form>
          {page < 7 && (
            <section>
              <button
                aria-label="Previous month"
                onClick={() => select(shift(-1))}
              >
                <ChevronLeft />
              </button>
              {date.toLocaleString("en-US", { month: "long", year: "numeric" })}
              <button aria-label="Next month" onClick={() => select(shift(1))}>
                <ChevronRight />
              </button>
            </section>
          )}
          {view && action && (
            <button className="primary" onClick={() => show(action)}>
              <Plus size={18} />{" "}
              {page === 2 ? "Edit limits" : "Add " + action.toLowerCase()}
            </button>
          )}
          {page < 7 && month !== thisMonth && (
            <button onClick={() => select(thisMonth)}>This month</button>
          )}
        </header>
        {error && !modal && <p role="alert">{error}</p>}
        <div className={overview ? "overview" : "gridbox"}>
          {overview && (
            <Overview
              summary={summary}
              budget={monthlyBudget}
              transactions={transactions}
              worth={<NetWorth total={sum(balances)} />}
              accounts={accountList}
              tip={
                tips && (
                  <BudgetTip
                    message={
                      spent.some((v, i) => v > plan[i])
                        ? "You’re over a category limit. Review spending before moving money from another category."
                        : articles[5][1]
                    }
                    onDismiss={() => dismiss(false)}
                  />
                )
              }
            />
          )}
          {page === 2 && summary}
          {[2, 6].includes(page) && monthlyBudget}
          {page === 1 && transactions}
          {page === 6 && worth}
          {[3, 6].includes(page) && accountList}
          {page === 4 && (
            <article>
              <h2>Savings goals</h2>
              <p>Goal tracking is unavailable.</p>
              <button disabled>Add goal</button>
            </article>
          )}
          {page === 5 && (
            <article>
              <h2>Monthly bills</h2>
              <p>Recurring payments are unavailable.</p>
              <button disabled>Add bill</button>
            </article>
          )}
          {page === 7 && (
            <>
              <input
                aria-label="Search"
                placeholder="Search lessons"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              {articles
                .filter((a) =>
                  a.join(" ").toLowerCase().includes(query.toLowerCase()),
                )
                .map(([title, body]) => (
                  <article key={title}>
                    <h2>{title}</h2>
                    <p>{body}</p>
                  </article>
                ))}
            </>
          )}
          {page === 8 && (
            <article>
              <h2>Workspace</h2>
              <label>
                Appearance
                <select
                  ref={(select) => {
                    if (select) {
                      select.value =
                        document.documentElement.dataset.theme ?? "system";
                    }
                  }}
                  onChange={(event) => {
                    const theme = event.target.value;
                    const root = document.documentElement;
                    if (theme === "system") {
                      delete root.dataset.theme;
                    } else {
                      root.dataset.theme = theme;
                    }
                    try {
                      localStorage.setItem("budgety.appearance", theme);
                    } catch {
                      // Keep the choice for this page visit.
                    }
                  }}
                >
                  <option value="system">System</option>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </label>
              <button
                onClick={() => {
                  const csv = [
                    "Date,Description,Type,USD,Account,Category,Destination",
                    ...entries.map((e) =>
                      [
                        e.date,
                        e.name,
                        e.type,
                        (e.amount / 100).toFixed(2),
                        accounts[e.account].name,
                        e.type === "Transfer"
                          ? ""
                          : (categories[e.category] ?? e.type),
                        e.type === "Transfer" ? accounts[e.to].name : "",
                      ]
                        .map(
                          (s) =>
                            '"' +
                            s
                              .replace(/^\s*[=+@-]/, "'$&")
                              .replaceAll('"', '""') +
                            '"',
                        )
                        .join(","),
                    ),
                  ].join("\r\n");
                  const link = document.createElement("a");
                  link.href = URL.createObjectURL(
                    new Blob([csv], { type: "text/csv" }),
                  );
                  link.download = "budgety.csv";
                  link.click();
                  URL.revokeObjectURL(link.href);
                }}
              >
                Export transactions CSV
              </button>
            </article>
          )}
        </div>
      </main>
      {modal && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={(e) => (pending ? e.preventDefault() : open(""))}
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const fields = new FormData(event.currentTarget);
              const read = (key: string) =>
                String(fields.get(key) ?? "").trim();
              const cents = (key: string) =>
                Math.round(Number(read(key)) * 100);
              const name = read("name"),
                amount = cents("amount"),
                account = +read("account"),
                to = +read("to"),
                type = read("type") || "Expense";
              if (fields.has("name") && !name) return warn("Enter a name.");
              if (modal === "Budget")
                return budget(
                  month,
                  plan.map((_, i) => cents(String(i))),
                );
              if (modal === "Account")
                return save({ action: "Account", name, amount, date: today });
              if (type === "Transfer" && account === to)
                return warn("Select two different accounts.");
              const date = read("date");
              return save(
                {
                  action: "Transaction",
                  name,
                  amount,
                  date,
                  type,
                  account: accounts[account].id,
                  to: accounts[to]?.id ?? "",
                  category: read("category"),
                  key: row ? { id: row.id, revision: row.revision } : undefined,
                },
                date.slice(0, 7),
              );
            }}
          >
            <h2>{modal}</h2>

            {modal === "Budget" ? (
              plan.map((v, i) => (
                <label key={i}>
                  {categories[i]}
                  <input
                    required
                    type="number"
                    min="0"
                    max="99999999"
                    step=".01"
                    name={String(i)}
                    defaultValue={v / 100}
                  />
                </label>
              ))
            ) : (
              <>
                <label>
                  Name
                  <input
                    required
                    name="name"
                    maxLength={60}
                    defaultValue={row?.name}
                  />
                </label>

                <label>
                  {modal === "Account" ? "Opening balance" : "Amount"} (USD)
                  <input
                    required
                    name="amount"
                    type="number"
                    min={modal === "Account" ? 0 : 0.01}
                    max="99999999"
                    step=".01"
                    defaultValue={row ? row.amount / 100 : undefined}
                  />
                </label>

                {modal === "Transaction" && (
                  <label>
                    Type
                    <select
                      name="type"
                      value={kind}
                      onChange={(e) => setKind(e.target.value)}
                    >
                      {["Expense", "Income", "Refund", "Transfer"].map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </label>
                )}
                {modal === "Transaction" && (
                  <>
                    <label>
                      Date
                      <input
                        required
                        type="date"
                        name="date"
                        max={today}
                        defaultValue={
                          row?.date ??
                          (month === today.slice(0, 7) ? today : month + "-01")
                        }
                      />
                    </label>
                    {["account", ...(kind === "Transfer" ? ["to"] : [])].map(
                      (field, i) => (
                        <label key={field}>
                          {i ? "Destination for transfers" : "Account"}
                          <select
                            required
                            name={field}
                            defaultValue={
                              i && row?.type === "Transfer"
                                ? row.to
                                : i
                                  ? 1
                                  : row?.account
                            }
                          >
                            {accounts.map((a, j) => (
                              <option key={j} value={j}>
                                {a.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      ),
                    )}
                    {kind !== "Transfer" && (
                      <label>
                        Category
                        <select
                          key={kind}
                          required
                          name="category"
                          defaultValue={data.categories[row?.category]?.id}
                        >
                          {data.categories
                            .filter(
                              (c) =>
                                c.kind ===
                                (kind === "Income" ? "INCOME" : "EXPENSE"),
                            )
                            .map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.name}
                              </option>
                            ))}
                        </select>
                      </label>
                    )}
                  </>
                )}
              </>
            )}
            {error && <p role="alert">{error}</p>}
            <section>
              <button disabled={pending} type="button" onClick={() => open("")}>
                Cancel
              </button>
              {row && modal === "Transaction" && (
                <button
                  type="button"
                  onClick={() => {
                    if (!pending && confirm("Delete transaction?"))
                      void save({
                        action: "Delete",
                        key: { id: row.id, revision: row.revision },
                      });
                  }}
                >
                  Delete
                </button>
              )}
              <button disabled={pending} className="primary">
                {pending ? "Saving…" : "Save"}
              </button>
            </section>
          </form>
        </dialog>
      )}
    </>
  );
}

export function SessionWatch({ view }: { view: string }) {
  useEffect(() => {
    let last = Date.now();
    function clear() {
      document.body.hidden = true;
      window.location.replace("/");
    }
    async function check() {
      try {
        const response = await fetch("/session", { cache: "no-store" });
        if (!response.ok || (await response.json()).view !== view) clear();
        else document.body.hidden = false;
      } catch {
        clear();
      }
    }
    function active() {
      if (Date.now() - last < 60000) return;
      last = Date.now();
      void fetch("/session", { method: "POST" })
        .then((r) => {
          if (!r.ok) clear();
        })
        .catch(clear);
    }
    function hide() {
      document.body.hidden = true;
    }
    function restore(event: PageTransitionEvent) {
      if (event.persisted) clear();
    }
    const timer = setInterval(check, 30000);
    window.addEventListener("pointerdown", active);
    window.addEventListener("keydown", active);
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", restore);
    window.addEventListener("focus", check);
    return () => {
      clearInterval(timer);
      window.removeEventListener("pointerdown", active);
      window.removeEventListener("keydown", active);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("focus", check);
    };
  }, [view]);
  return null;
}
