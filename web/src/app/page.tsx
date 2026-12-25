"use client";
import { useState, useEffect } from "react";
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
  ShoppingBasket,
  House,
  Bus,
  Coffee,
  Music,
  Briefcase,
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
const symbols = [House, ShoppingBasket, Bus, Coffee, Music, Briefcase];
const colors = [
  "#ac98ec",
  "#61c69e",
  "#f8b162",
  "#f09498",
  "#80afe9",
  "#69bfa0",
];
const categories = [
  "Housing",
  "Groceries",
  "Transport",
  "Dining",
  "Entertainment",
  "Work",
];
const usd = (n: number) =>
  (n / 100).toLocaleString("en-US", { style: "currency", currency: "USD" });
const local = (date: Date) =>
  new Date(+date - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
function seed(today: string) {
  const month = today.slice(0, 7);
  return {
    accounts: [
      { name: "Checking", balance: 241000 },
      { name: "Savings", balance: 320000 },
    ],
    limits: { [month]: [95000, 40000, 15000, 20000, 10000] },
    goals: [{ name: "Emergency fund", balance: 125000, target: 200000 }],
    bills: [{ name: "Internet", amount: 5500, day: 28, paid: [] as string[] }],
    entries: [
      "Campus payroll",
      "Rent",
      "Monthly pass",
      "Market Basket",
      "Spotify",
      "Campus payroll",
      "Trader Joe’s",
      "Blue Bottle Coffee",
    ]
      .map((name, i) => ({
        name,
        amount: [145000, 90000, 6500, 12800, 1199, 145000, 7240, 875][i],
        category: [5, 0, 2, 1, 4, 5, 1, 3][i],
        type: i % 5 === 0 ? "Income" : "Expense",
        account: 0,
        to: 1,
        date:
          month +
          "-" +
          String(
            Math.max(1, +today.slice(-2) - [23, 21, 17, 12, 6, 3, 1, 0][i]),
          ).padStart(2, "0"),
      }))
      .reverse(),
    tips: true,
  };
}
type Data = ReturnType<typeof seed>;
const key = "budgety-demo-v1";
export default function Home() {
  const [data, set] = useState<Data>();
  const [month, select] = useState("");
  const [page, go] = useState(0);
  const [modal, open] = useState("");
  const [edit, index] = useState(-1);
  const [query, search] = useState("");
  const [error, warn] = useState("");
  useEffect(() => {
    queueMicrotask(() => {
      const today = local(new Date());
      select(today.slice(0, 7));
      try {
        set(JSON.parse(localStorage.getItem(key) || "null") ?? seed(today));
      } catch {
        set(seed(today));
        warn("Could not load saved edits. Showing sample data.");
      }
    });
  }, []);
  const [more, setMore] = useState(false);
  if (!data) return <main>Loading Budgety…</main>;
  const { accounts, entries, limits, goals, bills } = data;
  const today = local(new Date());
  const date = new Date(month + "-01T12:00");
  const shift = (n: number) =>
    local(new Date(date.getFullYear(), date.getMonth() + n, 1)).slice(0, 7);
  const current = entries.filter((e) => e.date.startsWith(month));
  const plan = limits[month] ?? [0, 0, 0, 0, 0];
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
  const due = sum(
    bills.filter((b) => !b.paid.includes(month)).map((b) => b.amount),
  );
  const net = income - sum(spent);
  const until = (day: string) =>
    accounts.map(
      (a, i) =>
        a.balance +
        sum(
          entries
            .filter((e) => e.date <= day)
            .map(
              (e) =>
                (e.account === i
                  ? ["Expense", "Transfer"].includes(e.type)
                    ? -e.amount
                    : e.amount
                  : 0) + (e.type === "Transfer" && e.to === i ? e.amount : 0),
            ),
        ),
    );
  const end = local(new Date(date.getFullYear(), date.getMonth() + 1, 0));
  const balances = until(end < today ? end : today);
  const history = Array.from({ length: 6 }, (_, i) =>
    sum(until(shift(i - 5) + "-31" < today ? shift(i - 5) + "-31" : today)),
  );
  const row = entries[edit];
  function save(next: Data) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      set(next);
      open("");
      warn("");
    } catch {
      warn("Browser storage unavailable. Changes could not be saved.");
    }
  }
  function show(title: string, i = -1) {
    index(i);
    open(title);
    warn("");
  }
  const overview = page === 0;
  const action = [
    "Transaction",
    "Transaction",
    "Budget",
    "Account",
    "Goal",
    "Bill",
  ][page];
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
  return (
    <>
      <aside>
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
        <footer>
          Demo workspace
          <br />
          <small>Fictional data · Local only</small>
        </footer>
      </aside>
      <main
        onClick={() => setMore(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setMore(false);
        }}
      >
        <header>
          <h1>{menu[page]}</h1>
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
          {action && (
            <button className="primary" onClick={() => show(action)}>
              <Plus size={18} />{" "}
              {page === 2 ? "Edit limits" : "Add " + action.toLowerCase()}
            </button>
          )}
        </header>
        {error && !modal && <p role="alert">{error}</p>}
        <div className="gridbox">
          {(overview || page === 2) && (
            <article className="summary">
              <h2>Budget remaining</h2>
              <b>{usd(remaining)}</b>
              <section>
                <div>
                  Planned<h2>{usd(sum(plan))}</h2>
                </div>
                <div>
                  Spent<h2>{usd(sum(spent))}</h2>
                </div>
                <div>
                  Bills due<h2>{usd(due)}</h2>
                </div>
              </section>
              <details>
                <summary>How is this calculated?</summary>We subtract spending
                after refunds from your category limits. Bills count only after
                you confirm them.
              </details>
            </article>
          )}
          {(overview || page === 6) && (
            <>
              <article className="hero">
                <h2>Net worth</h2>
                <b>{usd(sum(balances))}</b>
                <div className="chart">
                  {history.map((v, i) => (
                    <div key={i}>
                      <div
                        style={{
                          height:
                            12 +
                            (70 * (v - Math.min(...history))) /
                              (Math.max(...history) - Math.min(...history) ||
                                1),
                        }}
                        title={usd(v)}
                      />
                      {new Date(shift(i - 5) + "-01T12:00").toLocaleString(
                        "en-US",
                        { month: "short" },
                      )}
                    </div>
                  ))}
                </div>
                <section>
                  {["Income", "Spending", "Net cash flow"].map((label, i) => (
                    <div key={label}>
                      {label}
                      <h2>{usd([income, sum(spent), net][i])}</h2>
                    </div>
                  ))}
                </section>
              </article>
            </>
          )}
          {[0, 2, 6].includes(page) && (
            <article>
              <section>
                <h2>Monthly budget</h2>
                <button onClick={() => show("Budget")}>Edit limits</button>
              </section>
              {page === 6 && <p>{usd(remaining)} remaining</p>}
              {plan.map((limit, i) => {
                const Icon = symbols[i];
                return (
                  <div className="limit" key={i}>
                    <section>
                      <i style={{ background: colors[i] + "35" }}>
                        <Icon size={18} />
                      </i>
                      {categories[i]}
                      <span>
                        {spent[i] > limit && (
                          <em>{usd(spent[i] - limit)} over</em>
                        )}
                        {usd(spent[i])} spent of {usd(limit)}
                      </span>
                    </section>
                    <div className="track">
                      <div
                        style={{
                          width:
                            Math.max(
                              0,
                              Math.min(100, (100 * spent[i]) / (limit || 1)),
                            ) + "%",
                          background: spent[i] > limit ? "#dc5555" : colors[i],
                        }}
                      />
                    </div>
                  </div>
                );
              })}
              {page === 2 && (
                <button
                  onClick={() => {
                    if (
                      !limits[shift(1)] ||
                      confirm("Replace next month’s limits?")
                    ) {
                      save({
                        ...data,
                        limits: { ...limits, [shift(1)]: plan },
                      });
                      select(shift(1));
                    }
                  }}
                >
                  Copy to next month →
                </button>
              )}
            </article>
          )}
          {[0, 1].includes(page) && (
            <article>
              <section>
                <h2>{overview ? "Recent transactions" : "Activity"}</h2>
                {overview ? (
                  <button onClick={() => go(1)}>View all →</button>
                ) : (
                  <input
                    aria-label="Search"
                    placeholder="Search"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                )}
              </section>
              {current.length === 0 && <p>No transactions this month.</p>}
              {current
                .filter((e) =>
                  [
                    e.name,
                    e.type,
                    categories[e.category],
                    accounts[e.account].name,
                    e.date,
                  ]
                    .join(" ")
                    .toLowerCase()
                    .includes(query.toLowerCase()),
                )
                .sort((a, b) => b.date.localeCompare(a.date))
                .slice(0, overview ? 5 : undefined)
                .map((e) => {
                  const Icon = symbols[e.category];
                  return (
                    <button
                      className="line"
                      key={entries.indexOf(e)}
                      onClick={() => show("Transaction", entries.indexOf(e))}
                    >
                      <i style={{ background: colors[e.category] + "35" }}>
                        <Icon size={19} />
                      </i>
                      <div>
                        {e.name}
                        <small>
                          {e.type === "Transfer"
                            ? "Transfer"
                            : categories[e.category]}{" "}
                          · {e.date.slice(5)}
                        </small>
                      </div>
                      <span
                        style={{
                          color: ["Income", "Refund"].includes(e.type)
                            ? "#087554"
                            : "",
                        }}
                      >
                        {e.type === "Expense"
                          ? "−"
                          : e.type === "Transfer"
                            ? ""
                            : "+"}
                        {usd(e.amount)}
                      </span>
                    </button>
                  );
                })}
            </article>
          )}
          {[0, 3, 6].includes(page) && (
            <article>
              <section>
                <h2>Accounts</h2>
                <button onClick={() => show("Account")}>+ Add account</button>
              </section>
              {accounts.map((a, i) => (
                <section className="line" key={i}>
                  <i>
                    <Landmark size={19} />
                  </i>
                  {a.name}
                  <span>{usd(balances[i])}</span>
                </section>
              ))}
              {page === 6 && (
                <p>
                  Cash-flow savings rate{" "}
                  {income
                    ? ((net / income) * 100).toFixed(1) + "%"
                    : "unavailable"}
                </p>
              )}
            </article>
          )}
          {[0, 4].includes(page) && (
            <article>
              <section>
                <h2>Savings goals</h2>
                <button onClick={() => go(4)}>Manage →</button>
              </section>
              {goals.map((g, i) => (
                <div className="limit" key={i}>
                  <section>
                    {g.name}
                    <span>
                      {usd(g.balance)} / {usd(g.target)}
                    </span>
                  </section>
                  <progress
                    aria-label={g.name}
                    value={g.balance}
                    max={g.target}
                  />
                  <button onClick={() => show("Contribution", i)}>
                    + Allocate
                  </button>
                </div>
              ))}
            </article>
          )}
          {[0, 5].includes(page) && (
            <article>
              <h2>Monthly bills</h2>
              {bills.map((b, i) => (
                <section className="line" key={i}>
                  {b.name} · Day {b.day}
                  <span>{usd(b.amount)}</span>
                  <button
                    disabled={
                      b.paid.includes(month) || month > today.slice(0, 7)
                    }
                    onClick={() => show("Confirm bill", i)}
                  >
                    {b.paid.includes(month) ? "Posted" : "Confirm"}
                  </button>
                </section>
              ))}
            </article>
          )}
          {overview && data.tips && (
            <article>
              <h2>Budget tip</h2>
              <p>
                {spent.some((v, i) => v > plan[i])
                  ? "You’re over a category limit. Review spending before moving money from another category."
                  : articles[5][1]}
              </p>
              <button onClick={() => save({ ...data, tips: false })}>
                Dismiss
              </button>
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
              <h2>Demo workspace</h2>
              <p>Edits stay in this browser. Use fictional values only.</p>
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
                        e.type === "Transfer" ? "" : categories[e.category],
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
              <button
                onClick={() => {
                  if (confirm("Replace all demo edits with sample data?")) {
                    save(seed(today));
                    select(today.slice(0, 7));
                    go(0);
                  }
                }}
              >
                Reset demo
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
          onCancel={() => open("")}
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
                return save({
                  ...data,
                  limits: {
                    ...limits,
                    [month]: plan.map((_, i) => cents(String(i))),
                  },
                });
              if (modal === "Account")
                return save({
                  ...data,
                  accounts: [...accounts, { name, balance: amount }],
                });
              if (modal === "Goal")
                return save({
                  ...data,
                  goals: [...goals, { name, target: amount, balance: 0 }],
                });
              if (modal === "Contribution")
                return save({
                  ...data,
                  goals: goals.map((g, i) =>
                    i === edit ? { ...g, balance: g.balance + amount } : g,
                  ),
                });
              if (modal === "Bill")
                return save({
                  ...data,
                  bills: [
                    ...bills,
                    { name, amount, day: +read("day"), paid: [] },
                  ],
                });
              if (type === "Transfer" && account === to)
                return warn("Select two different accounts.");
              const bill = modal === "Confirm bill" ? bills[edit] : undefined;
              const entry = {
                name: bill?.name ?? name,
                amount: bill?.amount ?? amount,
                date: read("date"),
                type,
                account,
                to,
                category: type === "Income" ? 5 : +read("category"),
              };
              save({
                ...data,
                entries: [
                  entry,
                  ...entries.filter((_, i) => bill || i !== edit),
                ],
                bills: bills.map((b) =>
                  b === bill ? { ...b, paid: [...b.paid, month] } : b,
                ),
              });
              select(entry.date.slice(0, 7));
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
                {!["Contribution", "Confirm bill"].includes(modal) && (
                  <label>
                    Name
                    <input
                      required
                      name="name"
                      maxLength={60}
                      defaultValue={row?.name}
                    />
                  </label>
                )}
                {modal !== "Confirm bill" && (
                  <label>
                    {modal === "Account"
                      ? "Opening balance"
                      : modal === "Goal"
                        ? "Target"
                        : "Amount"}{" "}
                    (USD)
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
                )}
                {modal === "Bill" && (
                  <label>
                    Day each month
                    <input required type="number" name="day" min="1" max="28" />
                  </label>
                )}
                {modal === "Transaction" && (
                  <label>
                    Type
                    <select name="type" defaultValue={row?.type}>
                      {["Expense", "Income", "Refund", "Transfer"].map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </label>
                )}
                {["Transaction", "Confirm bill"].includes(modal) && (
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
                    {[
                      "account",
                      ...(modal === "Transaction" ? ["to"] : []),
                    ].map((field, i) => (
                      <label key={field}>
                        {i ? "Destination for transfers" : "Account"}
                        <select
                          name={field}
                          defaultValue={i ? (row?.to ?? 1) : row?.account}
                        >
                          {accounts.map((a, j) => (
                            <option key={j} value={j}>
                              {a.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    ))}
                    <label>
                      Spending category
                      <select name="category" defaultValue={row?.category}>
                        {categories.slice(0, 5).map((c, i) => (
                          <option key={c} value={i}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </label>
                  </>
                )}
              </>
            )}
            {error && <p role="alert">{error}</p>}
            <section>
              <button type="button" onClick={() => open("")}>
                Cancel
              </button>
              {row && modal === "Transaction" && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm("Delete transaction?"))
                      save({
                        ...data,
                        entries: entries.filter((e) => e !== row),
                      });
                  }}
                >
                  Delete
                </button>
              )}
              <button className="primary">Save</button>
            </section>
          </form>
        </dialog>
      )}
    </>
  );
}
