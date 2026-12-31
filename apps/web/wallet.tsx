"use client";
import { format, parseISO } from "date-fns";
import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { CategoryDetail } from "./components/category-detail";
import {
  ChecklistWorkspace,
  taskCount,
} from "./components/checklist-workspace";
import { FundingHistory, MonthlyTimeline } from "./components/funding-history";
import { ReportWorkspace } from "./components/report-workspace";
import { RuleReview } from "./components/rule-review";
import { RulesWorkspace } from "./components/rules-workspace";
import { ScenarioTools } from "./components/scenarios";

import {
  ArrowUpRight,
  BookOpen,
  FileBarChart,
  LayoutDashboard,
  ListChecks,
  Menu,
  PanelLeftClose,
  Plus,
  ReceiptText,
  ScanSearch,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Wallet as WalletIcon,
} from "lucide-react";
import { Cell, Pie, PieChart, Tooltip } from "recharts";
import {
  ceilings,
  evaluate,
  revalidateExpense,
} from "../../packages/compliance-engine/src";
import {
  categories,
  cents,
  emptyAlloc,
  makeProfile,
  money,
  receivedTotal,
  reference,
  totals,
  uid,
  type Category,
  type Expense,
  type Kind,
  type Profile,
} from "../../packages/domain/src";
import { packs, sources } from "../../packages/program-rules/src";
import { eligibility } from "../../packages/program-rules/src/categories";
import {
  db,
  recoverPendingWrites,
  saveProfile,
} from "../../packages/storage/src";
import { backupSchema } from "../../packages/storage/src/backup";
import { Button } from "./components/ui/button";
import { ConfirmDialog } from "./components/ui/confirm-dialog";
const nav = [
  ["dashboard", "Dashboard", LayoutDashboard],
  ["planner", "Spend planner", SlidersHorizontal],
  ["expenses", "Expense ledger", ReceiptText],
  ["expense-checker", "Expense checker", ScanSearch],
  ["funding", "Funding", WalletIcon],
  ["checklists", "Checklists", ListChecks],
  ["rules", "Rules explorer", BookOpen],
  ["reports", "Reports", FileBarChart],
  ["settings", "Settings", Settings],
] as const;
const colors = [
  "#43c9a5",
  "#6d94e8",
  "#a58be3",
  "#e6b465",
  "#65b8ca",
  "#e18d79",
  "#8295aa",
  "#344255",
];
const kindNames: Record<Kind, string> = {
  standard: "Standard private school",
  iep: "Private school with qualifying IEP",
  home: "Homeschool or other eligible setting",
};
const blankExpense = (): Expense => ({
  id: uid(),
  name: "",
  category: "Tuition",
  cents: 0,
  status: "Draft",
  date: new Date().toISOString().slice(0, 10),
  provider: "",
  approved: false,
  condition: false,
  related: false,
  relationship: "unknown",
  receipt: "",
});
function demoProfiles(): Profile[] {
  const a = makeProfile("Demo · Private school", "standard", "2026-27");
  a.demo = true;
  a.award = 1047400;
  a.received = 1047400;
  a.plans[0].allocations = {
    ...emptyAlloc(),
    Tuition: 700000,
    Tutoring: 120000,
    Materials: 65000,
    Transportation: 40000,
    Technology: 85000,
  };
  const b = makeProfile("Demo · Qualifying IEP", "iep", "2026-27");
  b.demo = true;
  b.award = 2250000;
  b.received = 1125000;
  b.plans[0].allocations = {
    ...emptyAlloc(),
    Tuition: 1400000,
    Therapies: 500000,
    Tutoring: 200000,
    Materials: 100000,
  };
  b.expenses = [
    {
      ...blankExpense(),
      name: "Fictional therapy session",
      provider: "Fictional provider",
      category: "Therapies",
      cents: 15000,
      status: "Pending verification",
    },
  ];
  const c = makeProfile("Demo · Homeschool", "home", "2026-27");
  c.demo = true;
  c.award = 200000;
  c.received = 200000;
  c.expenses = [
    {
      ...blankExpense(),
      name: "Fictional tablet",
      provider: "Fictional vendor",
      category: "Technology",
      cents: 25000,
      status: "Pending verification",
    },
  ];
  c.plans[0].allocations = {
    ...emptyAlloc(),
    Materials: 60000,
    Tutoring: 50000,
    Other: 15000,
  };
  c.expenses.push(
    ...[
      ["Fictional curriculum", "Materials", "Instructional materials", 20000],
      ["Fictional tutoring", "Tutoring", "Private tutoring", 10000],
      ["Fictional assessment", "Other", "Academic assessment", 5000],
    ].map(([name, category, subcategory, amount]) => ({
      ...blankExpense(),
      name: String(name),
      provider: "Fictional provider",
      category: category as Category,
      subcategory: String(subcategory),
      cents: Number(amount),
      status: "Pending verification" as const,
    })),
  );
  return [a, b, c];
}
function download(name: string, data: string, type: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}
export default function Wallet({ section }: { section: string }) {
  const [profiles, setProfiles] = useState<Profile[]>([]),
    [selected, setSelected] = useState(""),
    [ready, setReady] = useState(false),
    [theme, setTheme] = useState("dark"),
    [menu, setMenu] = useState(false),
    [collapsed, setCollapsed] = useState(false),
    [statusFilter, setStatusFilter] = useState("All"),
    [dateFilter, setDateFilter] = useState(""),
    [sort, setSort] = useState("Newest"),
    [saved, setSaved] = useState(""),
    [step, setStep] = useState(0),
    [draft, setDraft] = useState<Profile | null>(null),
    [expense, setExpense] = useState<Expense | null>(null),
    [query, setQuery] = useState(""),
    [filter, setFilter] = useState("All"),
    [history, setHistory] = useState<Profile[]>([]),
    [future, setFuture] = useState<Profile[]>([]),
    [notice, setNotice] = useState("");
  useEffect(() => {
    (async () => {
      await recoverPendingWrites();
      const list = await db.profiles.toArray();
      setProfiles(list);
      setSelected(localStorage.getItem("selected") || list[0]?.id || "");
      setTheme(localStorage.getItem("theme") || "dark");
      setReady(true);
    })();
  }, []);
  useEffect(() => {
    if (!ready) return;
    const media = matchMedia("(prefers-color-scheme: light)");
    const apply = () => {
      document.documentElement.dataset.theme =
        theme === "system"
          ? matchMedia("(prefers-color-scheme: light)").matches
            ? "light"
            : "dark"
          : theme;
    };
    apply();
    media.addEventListener("change", apply);
    localStorage.setItem("theme", theme);
    return () => media.removeEventListener("change", apply);
  }, [theme, ready]);
  const { register, setValue, trigger } = useForm<{ name: string }>({
    defaultValues: { name: "" },
  });
  const p =
    profiles.find((x) => x.id === selected && !x.archived) ||
    profiles.find((x) => !x.archived);
  async function persist(next: Profile) {
    setProfiles((old) => [...old.filter((x) => x.id !== next.id), next]);
    setSelected(next.id);
    localStorage.setItem("selected", next.id);
    await saveProfile(next);
    setSaved(
      new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    );
  }
  function update(next: Profile) {
    if (p) {
      setHistory((h) => [...h, p]);
      setFuture([]);
    }
    return persist(next);
  }
  function start() {
    setDraft(makeProfile("Student", "standard", "2026-27"));
    setStep(0);
    location.href = "/onboarding/";
  }
  async function demo() {
    const samples = demoProfiles();
    await db.profiles.bulkPut(samples);
    setProfiles((old) => [...old, ...samples]);
    setSelected(samples[0].id);
    localStorage.setItem("selected", samples[0].id);
    localStorage.setItem("initialized", "yes");
    if (section !== "dashboard") location.href = "/";
  }
  function link(s: string) {
    return s === "dashboard" ? "/" : "/" + s + "/";
  }
  const t = p ? totals(p) : null;
  const cap = p ? ceilings(p) : null;
  const pack = packs.find(
    (x) => x.year === p?.year && x.state === (p?.state || "TX"),
  );
  const active = t?.plan;
  const title = nav.find((n) => n[0] === section)?.[1] || "Program setup";
  const moneyField = (
    label: string,
    value: number | null,
    change: (v: number | null) => void,
    nullable = false,
  ) => (
    <label>
      {label}
      <input
        inputMode="decimal"
        type="number"
        min="0"
        step=".01"
        key={label + ":" + String(value)}
        defaultValue={value === null ? "" : (value / 100).toFixed(2)}
        onBlur={(e) => {
          const next =
            nullable && !e.target.value ? null : cents(e.target.value);
          if (next !== value) change(next);
        }}
      />
    </label>
  );
  async function saveExpense(status: Expense["status"]) {
    setValue("name", expense?.name || "");
    if (!(await trigger("name"))) {
      setNotice("Enter a description.");
      return;
    }
    if (!p || !expense || !expense.name || expense.cents <= 0) return;
    const e = {
      ...expense,
      status,
      scenarioId: expense.scenarioId || p.active,
      validationHistory: [
        ...(expense.validationHistory || []),
        ...(expense.validation ? [expense.validation] : []),
      ],
      validation: {
        version: "tx-2",
        evaluatedAt: new Date().toISOString(),
        results: evaluate(p, expense, expense.id),
      },
    };
    if (
      status === "Planned" &&
      evaluate(p, e, e.id).some((r) => r.status !== "Passes configured checks")
    ) {
      setNotice("Resolve the checks or save as pending verification.");
      return;
    }
    await update({
      ...p,
      expenses: [...p.expenses.filter((x) => x.id !== e.id), e],
    });
    setExpense(null);
    setNotice("Expense saved locally.");
  }
  const expenseForm = p && expense && (
    <section className="panel form">
      <h2>Check an expense</h2>
      <div className="fields">
        <label>
          Description
          <input
            {...register("name", { required: true })}
            value={expense.name}
            onChange={(e) => {
              setValue("name", e.target.value);
              setExpense({ ...expense, name: e.target.value });
            }}
            required
          />
        </label>
        <label>
          Category
          <select
            aria-label="Category"
            value={expense.category}
            onChange={(e) =>
              setExpense({
                ...expense,
                category: e.target.value as Category,
                subcategory: "",
                condition: false,
              })
            }
          >
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Subcategory
          <select
            aria-label="Subcategory"
            value={expense.subcategory || ""}
            onChange={(e) =>
              setExpense({ ...expense, subcategory: e.target.value })
            }
          >
            <option value="">Select a type</option>
            {eligibility[expense.category].subcategories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Relationship to participant
          <select
            aria-label="Relationship to participant"
            value={expense.relationship || "unknown"}
            onChange={(e) =>
              setExpense({
                ...expense,
                relationship: e.target.value as Expense["relationship"],
                related: e.target.value === "prohibited",
              })
            }
          >
            <option value="unknown">Unsure</option>
            <option value="none">Outside prohibited relationship</option>
            <option value="prohibited">
              Within third degree by blood or marriage
            </option>
          </select>
        </label>
        <label>
          Provider verification date (optional)
          <input
            type="date"
            value={expense.providerVerifiedAt || ""}
            onChange={(e) =>
              setExpense({ ...expense, providerVerifiedAt: e.target.value })
            }
          />
        </label>
        <label>
          Amount in dollars
          <input
            type="number"
            min="0"
            step=".01"
            value={expense.cents ? expense.cents / 100 : ""}
            onChange={(e) =>
              setExpense({ ...expense, cents: cents(e.target.value) })
            }
          />
        </label>
        <label>
          Purchase date
          <input
            type="date"
            value={expense.date}
            onChange={(e) => setExpense({ ...expense, date: e.target.value })}
          />
        </label>
        <label>
          Provider
          <input
            value={expense.provider}
            onChange={(e) =>
              setExpense({ ...expense, provider: e.target.value })
            }
          />
        </label>
        <label>
          Receipt reference (optional)
          <input
            value={expense.receipt}
            onChange={(e) =>
              setExpense({ ...expense, receipt: e.target.value })
            }
          />
        </label>
      </div>
      <p className="result">
        {eligibility[expense.category].conditions} · Texas Education Code{" "}
        {eligibility[expense.category].reference}
      </p>
      {(["approved", "condition"] as const).map((k, i) => (
        <label className="check" key={k}>
          <input
            type="checkbox"
            checked={expense[k]}
            onChange={(e) => setExpense({ ...expense, [k]: e.target.checked })}
          />
          {
            [
              "Provider is preapproved",
              "Applicable category conditions are confirmed",
              "Provider is related to the participant",
            ][i]
          }
        </label>
      ))}
      {expense.category === "Therapies" && (
        <>
          <label className="check">
            <input
              type="checkbox"
              checked={!!expense.educationalPurpose}
              onChange={(e) =>
                setExpense({ ...expense, educationalPurpose: e.target.checked })
              }
            />
            Purpose is educational
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={!!expense.coverageConfirmed}
              onChange={(e) =>
                setExpense({ ...expense, coverageConfirmed: e.target.checked })
              }
            />
            Cost is not covered by applicable insurance or public benefits
          </label>
        </>
      )}
      {expense.category === "Technology" && (
        <label>
          Educational requirement evidence
          <select
            aria-label="Educational requirement evidence"
            value={expense.technologyEvidence || "unknown"}
            onChange={(e) =>
              setExpense({
                ...expense,
                technologyEvidence: e.target
                  .value as Expense["technologyEvidence"],
              })
            }
          >
            <option value="unknown">Unconfirmed</option>
            <option value="required">
              Required by education provider or vendor
            </option>
            <option value="prescribed">
              Prescribed by physician for education
            </option>
          </select>
        </label>
      )}
      <div aria-live="polite">
        {evaluate(p, expense, expense.id).map((r, i) => (
          <p className="result" key={i}>
            <strong>{r.status}</strong> · {r.reason}{" "}
            <a href={r.source}>Source</a>
          </p>
        ))}
      </div>
      <div className="actions">
        <button onClick={() => saveExpense("Planned")}>Add to plan</button>
        <button onClick={() => saveExpense("Pending verification")}>
          Save for review
        </button>
        <button onClick={() => saveExpense("Draft")}>Save draft</button>
        <button className="ghost" onClick={() => setExpense(null)}>
          Close
        </button>
      </div>
    </section>
  );
  return (
    <div className={collapsed ? "shell collapsed" : "shell"}>
      <aside className={menu ? "sidebar open" : "sidebar"}>
        <div className="brand">
          <div className="brandmark">
            <WalletIcon size={23} />
          </div>
          <div>
            <b>Ledger</b>
            <small>ESA Wallet Planner</small>
          </div>
        </div>
        <div className="navlabel">WORKSPACE</div>
        <nav>
          {nav.map(([s, n, Icon]) => (
            <a
              key={s}
              className={section === s ? "selected" : ""}
              href={link(s)}
            >
              <Icon size={19} />
              {n}
            </a>
          ))}
        </nav>
        <div className="sidebarfoot">
          <ShieldCheck size={20} />
          <div>
            Private workspace<small>Stored on this device</small>
          </div>
        </div>
      </aside>
      <div className="main">
        <header>
          <button
            className="ghost desktop-toggle"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setCollapsed(!collapsed)}
          >
            <PanelLeftClose size={18} />
          </button>
          <button
            className="ghost mobile"
            aria-label="Toggle navigation"
            onClick={() => setMenu(!menu)}
          >
            <Menu />
          </button>
          <span className="crumb">
            Workspace <span>/</span> {title}
          </span>
          <div className="toptools">
            {p && (
              <select
                aria-label="Student profile"
                value={p.id}
                onChange={(e) => {
                  setSelected(e.target.value);
                  setHistory([]);
                  setFuture([]);
                  localStorage.setItem("selected", e.target.value);
                }}
              >
                {profiles
                  .filter((x) => !x.archived)
                  .map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.nickname}
                    </option>
                  ))}
              </select>
            )}
            {p && (
              <select
                aria-label="Academic year"
                value={p.year}
                onChange={(e) => {
                  const year = e.target.value;
                  const existing = profiles.find(
                    (x) =>
                      (x.studentGroupId || x.id) ===
                        (p.studentGroupId || p.id) &&
                      x.year === year &&
                      !x.archived,
                  );
                  if (existing) {
                    setSelected(existing.id);
                    localStorage.setItem("selected", existing.id);
                  } else if (
                    confirm("Create a separate plan for this academic year?")
                  ) {
                    const next = makeProfile(p.nickname, p.kind, year);
                    next.studentGroupId = p.studentGroupId || p.id;
                    void persist(next);
                  }
                }}
              >
                <option value="2026-27">2026–27</option>
                <option value="2027-28">2027–28</option>
              </select>
            )}
            <select
              aria-label="Theme"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
            >
              <option value="dark">Dark</option>
              <option value="light">Light</option>
              <option value="system">System</option>
            </select>
          </div>
        </header>
        <main>
          <div className="eyebrow">
            <span className="dot" /> TEXAS EDUCATION FREEDOM ACCOUNTS
          </div>
          {section !== "onboarding" && (
            <div className="heading">
              <div>
                <h1>{title}</h1>
                <p>
                  {section === "dashboard"
                    ? "Your education funding at a glance."
                    : "Manage your local education funding workspace."}
                </p>
              </div>
              {p && (
                <span className="saved">
                  {saved ? "Saved " + saved : "Local workspace"}
                </span>
              )}
            </div>
          )}
          {!ready ? (
            <p>Loading workspace…</p>
          ) : section === "onboarding" || !p ? (
            <section className="panel onboarding">
              {!draft ? (
                <>
                  <h2>Set up your education wallet</h2>
                  <p>Choose a program and create a private, local plan.</p>
                  <button
                    onClick={() => {
                      setDraft(makeProfile("Student", "standard", "2026-27"));
                      setStep(0);
                    }}
                  >
                    Start setup
                  </button>{" "}
                  <button
                    className="ghost"
                    onClick={() => {
                      demo();
                    }}
                  >
                    Explore sample profile
                  </button>
                </>
              ) : (
                <>
                  <div className="eyebrow">STEP {step + 1} OF 5</div>
                  <h2>
                    {
                      [
                        "Program",
                        "Student profile",
                        "Funding",
                        "Planning priorities",
                        "Review",
                      ][step]
                    }
                  </h2>
                  {step === 0 && (
                    <div className="fields">
                      <label>
                        State
                        <select>
                          <option>Texas</option>
                          <option disabled>Other states — unsupported</option>
                        </select>
                      </label>
                      <label>
                        Academic year
                        <select
                          value={draft.year}
                          onChange={(e) =>
                            setDraft({ ...draft, year: e.target.value })
                          }
                        >
                          <option>2026-27</option>
                          <option>2027-28</option>
                        </select>
                      </label>
                    </div>
                  )}
                  {step === 1 && (
                    <div className="fields">
                      <label>
                        Student setting
                        <select
                          value={draft.kind}
                          onChange={(e) =>
                            setDraft({ ...draft, kind: e.target.value as Kind })
                          }
                        >
                          {Object.entries(kindNames).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Nickname (optional)
                        <input
                          value={draft.nickname}
                          onChange={(e) =>
                            setDraft({ ...draft, nickname: e.target.value })
                          }
                        />
                      </label>
                    </div>
                  )}
                  {step === 2 && (
                    <div className="fields">
                      <label>
                        Funding status
                        <select
                          value={draft.fundingStatus || "Estimated"}
                          onChange={(e) => {
                            const value = e.target
                              .value as Profile["fundingStatus"];
                            setDraft((d) =>
                              d ? { ...d, fundingStatus: value } : d,
                            );
                          }}
                        >
                          <option>Estimated</option>
                          <option>Confirmed</option>
                          <option>Receiving transfers</option>
                        </select>
                      </label>
                      {moneyField(
                        "Confirmed annual award (leave blank if unknown)",
                        draft.award,
                        (v) => setDraft({ ...draft, award: v }),
                        true,
                      )}
                      {moneyField("Received this year", draft.received, (v) =>
                        setDraft({ ...draft, received: v || 0 }),
                      )}
                      {moneyField("Prior year carryover", draft.carry, (v) =>
                        setDraft({ ...draft, carry: v || 0 }),
                      )}
                      {moneyField(
                        "Existing expenditure",
                        draft.priorSpent,
                        (v) => setDraft({ ...draft, priorSpent: v || 0 }),
                      )}
                    </div>
                  )}
                  {step === 3 && (
                    <>
                      <p>
                        Choose relevant categories and optional initial
                        allocations.
                      </p>
                      <div className="fields">
                        {categories.map((c) => (
                          <React.Fragment key={c}>
                            {moneyField(c, draft.plans[0].allocations[c], (v) =>
                              setDraft({
                                ...draft,
                                plans: [
                                  {
                                    ...draft.plans[0],
                                    allocations: {
                                      ...draft.plans[0].allocations,
                                      [c]: v || 0,
                                    },
                                  },
                                ],
                              }),
                            )}
                          </React.Fragment>
                        ))}
                      </div>
                    </>
                  )}
                  {step === 4 && (
                    <p>
                      {kindNames[draft.kind]} · Texas {draft.year} · Received{" "}
                      {money(receivedTotal(draft))} · Carryover{" "}
                      {money(draft.carry)} · Spent {money(draft.priorSpent)} ·{" "}
                      {money(
                        draft.award ?? reference(draft.kind, draft.year) ?? 0,
                      )}{" "}
                      {draft.award === null ? "reference only" : "confirmed"} ·
                      Rule pack tx-2. Verify current guidance before spending.
                    </p>
                  )}
                  <div className="actions">
                    <button
                      className="ghost"
                      onClick={() => setStep(Math.max(0, step - 1))}
                      disabled={!step}
                    >
                      Back
                    </button>
                    <button
                      onClick={() => {
                        if (step < 4) setStep(step + 1);
                        else {
                          void persist(draft).then(() => (location.href = "/"));
                        }
                      }}
                    >
                      {step === 4 ? "Save profile" : "Continue"}
                    </button>
                  </div>
                </>
              )}
            </section>
          ) : (
            p &&
            t && (
              <>
                {p.demo && (
                  <div className="banner">
                    Synthetic demonstration profile · All amounts are
                    illustrative.{" "}
                    <button
                      className="ghost"
                      onClick={() => {
                        void db.profiles
                          .bulkDelete(
                            profiles.filter((x) => x.demo).map((x) => x.id),
                          )
                          .then(() => {
                            localStorage.setItem("initialized", "yes");
                            location.href = "/onboarding/";
                          });
                      }}
                    >
                      Clear demo
                    </button>
                  </div>
                )}
                {section === "dashboard" && (
                  <>
                    <div className="hero">
                      <div className="heroTop">
                        <span>
                          <WalletIcon size={17} /> AVAILABLE BALANCE
                        </span>
                        <span className="pill">Texas · {p.year}</span>
                      </div>
                      <div className="big">{money(t.available)}</div>
                      <p>Based on funds received and recorded spending</p>
                      <div className="heroMetrics">
                        {[
                          [
                            "Annual award",
                            p.award === null ? "Unconfirmed" : money(p.award),
                          ],
                          ["Received", money(receivedTotal(p))],
                          ["Spent", money(t.spent)],
                          ["Committed", money(t.planned)],
                        ].map(([l, v]) => (
                          <div key={l}>
                            <small>{l}</small>
                            <strong>{v}</strong>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="grid">
                      <section className="panel allocation">
                        <div className="panelhead">
                          <div>
                            <div className="eyebrow">BUDGET</div>
                            <h2>Allocation overview</h2>
                          </div>
                          <a href="/planner/">
                            Edit plan <ArrowUpRight size={15} />
                          </a>
                        </div>
                        <div className="chartrow">
                          <div className="chart">
                            <PieChart width={220} height={220}>
                              <Pie
                                isAnimationActive={false}
                                data={
                                  [
                                    ...categories.map((c) => ({
                                      name: c,
                                      value: active?.allocations[c] || 0,
                                    })),
                                    {
                                      name: "Unallocated",
                                      value: Math.max(0, t.unallocated),
                                    },
                                  ].filter((x) => x.value > 0).length
                                    ? [
                                        ...categories.map((c) => ({
                                          name: c,
                                          value: active?.allocations[c] || 0,
                                        })),
                                        {
                                          name: "Unallocated",
                                          value: Math.max(0, t.unallocated),
                                        },
                                      ]
                                    : [{ name: "Unallocated", value: 1 }]
                                }
                                innerRadius={72}
                                outerRadius={96}
                                paddingAngle={2}
                                dataKey="value"
                                stroke="none"
                              >
                                {colors.map((c, i) => (
                                  <Cell key={i} fill={c} />
                                ))}
                              </Pie>
                              <Tooltip formatter={(v) => money(Number(v))} />
                            </PieChart>
                          </div>
                          <div className="legend">
                            {categories.map((c, i) => (
                              <CategoryDetail
                                key={c}
                                profile={p}
                                category={c}
                                color={colors[i]}
                              />
                            ))}
                            <div className="legend-button">
                              <i style={{ background: colors[7] }} />
                              <span>Unallocated</span>
                              <b>{money(t.unallocated)}</b>
                            </div>
                          </div>
                        </div>
                      </section>
                      <section className="panel">
                        <div className="eyebrow">COMPLIANCE</div>
                        <h2>Technology limit</h2>
                        <p>10% of annual transfers</p>
                        <div className="meter">
                          <i
                            style={{
                              width:
                                Math.min(
                                  100,
                                  ((active?.allocations.Technology || 0) /
                                    Math.max(1, cap!.projected)) *
                                    100,
                                ) + "%",
                            }}
                          />
                        </div>
                        <div className="rows">
                          {[
                            ["Projected ceiling", cap!.projected],
                            [
                              "Spent",
                              p.expenses
                                .filter(
                                  (e) =>
                                    e.category === "Technology" &&
                                    e.status === "Paid externally",
                                )
                                .reduce((a, e) => a + e.cents, 0),
                            ],
                            [
                              "Outstanding expenses",
                              p.expenses
                                .filter(
                                  (e) =>
                                    e.category === "Technology" &&
                                    (e.status === "Planned" ||
                                      e.status === "Pending verification") &&
                                    (!e.scenarioId ||
                                      e.scenarioId === p.active),
                                )
                                .reduce((a, e) => a + e.cents, 0),
                            ],
                            ["Validated ceiling", cap!.validated],
                            [
                              "Planned allocation",
                              active?.allocations.Technology || 0,
                            ],
                            [
                              "Projected headroom",
                              cap!.projected -
                                Math.max(
                                  active?.allocations.Technology || 0,
                                  p.expenses
                                    .filter(
                                      (e) =>
                                        e.category === "Technology" &&
                                        e.status !== "Cancelled" &&
                                        e.status !== "Draft" &&
                                        (!e.scenarioId ||
                                          e.scenarioId === p.active ||
                                          e.status === "Paid externally"),
                                    )
                                    .reduce((a, e) => a + e.cents, 0),
                                ),
                            ],
                            [
                              "Validated headroom",
                              cap!.validated -
                                p.expenses
                                  .filter(
                                    (e) =>
                                      e.category === "Technology" &&
                                      e.status !== "Cancelled" &&
                                      e.status !== "Draft",
                                  )
                                  .reduce((a, e) => a + e.cents, 0),
                            ],
                          ].map(([l, v]) => (
                            <div key={l}>
                              <span>{l}</span>
                              <b>{money(Number(v))}</b>
                            </div>
                          ))}
                        </div>
                        <a href="/rules/">View rule sources ↗</a>
                      </section>
                    </div>
                    <section className="panel timeline">
                      <div className="panelhead">
                        <div>
                          <div className="eyebrow">FUNDING OUTLOOK</div>
                          <h2>Installment timeline</h2>
                        </div>
                        <a href="/funding/">Manage funding ↗</a>
                      </div>
                      {pack?.scheduleStatus === "verified" ? (
                        <>
                          <p>
                            Initial timing depends on enrollment confirmation.
                            Transfers must be confirmed individually.
                          </p>
                          <div className="timelineSteps">
                            {(p.kind === "home"
                              ? [{ month: 7, share: 100 }]
                              : pack.installments
                            ).map((x) => (
                              <div key={x.month}>
                                <i />
                                <b>
                                  {new Date(
                                    Number(p.year.slice(0, 4)) +
                                      (x.month < 7 ? 1 : 0),
                                    x.month - 1,
                                    1,
                                  ).toLocaleString("en", {
                                    month: "long",
                                    day: "numeric",
                                  })}
                                </b>
                                <small>{x.share}% scheduled</small>
                              </div>
                            ))}
                          </div>
                        </>
                      ) : (
                        <p>
                          Installment schedule requires confirmation for this
                          academic year.
                        </p>
                      )}
                      <a href={sources.funding}>Official schedule ↗</a>
                    </section>
                    <MonthlyTimeline profile={p} />
                    <div className="grid">
                      <section className="panel">
                        <div className="panelhead">
                          <h2>Recent activity</h2>
                          <a href="/expenses/">View ledger ↗</a>
                        </div>
                        {p.expenses.filter(
                          (e) => e.status === "Pending verification",
                        ).length > 0 && (
                          <p role="status">
                            {
                              p.expenses.filter(
                                (e) => e.status === "Pending verification",
                              ).length
                            }{" "}
                            expenses require verification.{" "}
                            <a href="/expenses/">Review ledger</a>
                          </p>
                        )}
                        {p.expenses.length ? (
                          p.expenses
                            .slice(-5)
                            .reverse()
                            .map((e) => (
                              <div className="rows" key={e.id}>
                                <div>
                                  <span>
                                    {e.name} · {e.status}
                                  </span>
                                  <b>{money(e.cents)}</b>
                                </div>
                              </div>
                            ))
                        ) : (
                          <p>No expenses recorded yet.</p>
                        )}
                        <a className="button" href="/expense-checker/">
                          Check an expense
                        </a>
                      </section>
                      <section className="panel">
                        <h2>Next steps</h2>
                        <p>
                          {taskCount(p)} of {19} tasks completed
                        </p>
                        <div className="meter">
                          <i
                            style={{
                              width: (taskCount(p) / 19) * 100 + "%",
                            }}
                          />
                        </div>
                        <a href="/checklists/">Open checklist ↗</a>
                        <p>
                          {pack?.application
                            ? `Application window ${pack.application.opens} through ${pack.application.closes}. Continuing recipients should review recertification.`
                            : "Review the applicable application or recertification guidance."}
                        </p>
                        <a href={sources.families}>Official guidance ↗</a>
                      </section>
                    </div>
                  </>
                )}
                {section === "planner" && active && (
                  <section className="panel">
                    <h2>Spend plan builder</h2>
                    <div className="actions">
                      <select
                        aria-label="Scenario"
                        value={p.active}
                        onChange={(e) =>
                          update({ ...p, active: e.target.value })
                        }
                      >
                        {p.plans.map((x) => (
                          <option key={x.id} value={x.id}>
                            {x.name}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => {
                          const id = uid();
                          update({
                            ...p,
                            active: id,
                            plans: [
                              ...p.plans,
                              {
                                ...active,
                                id,
                                name: "Copy of " + active.name,
                                allocations: { ...active.allocations },
                              },
                            ],
                          });
                        }}
                      >
                        Duplicate scenario
                      </button>
                      <button
                        className="ghost"
                        disabled={!history.length}
                        onClick={() => {
                          const old = history.at(-1)!;
                          setFuture((f) => [...f, p]);
                          setHistory((h) => h.slice(0, -1));
                          void persist(old);
                        }}
                      >
                        Undo
                      </button>
                      <button
                        className="ghost"
                        disabled={!future.length}
                        onClick={() => {
                          const n = future.at(-1)!;
                          setHistory((h) => [...h, p]);
                          setFuture((f) => f.slice(0, -1));
                          void persist(n);
                        }}
                      >
                        Redo
                      </button>
                    </div>
                    <div className="fields">
                      {categories.map((c) => (
                        <React.Fragment key={c}>
                          {moneyField(c, active.allocations[c], (v) =>
                            update({
                              ...p,
                              plans: p.plans.map((x) =>
                                x.id === p.active
                                  ? {
                                      ...x,
                                      allocations: {
                                        ...x.allocations,
                                        [c]: v || 0,
                                      },
                                    }
                                  : x,
                              ),
                            }),
                          )}
                        </React.Fragment>
                      ))}
                    </div>
                    <div
                      className="allocation-bar"
                      aria-label="Category allocation distribution"
                    >
                      {categories.map((c, i) => (
                        <span
                          key={c}
                          title={c + " " + money(active.allocations[c])}
                          style={{
                            background: colors[i],
                            width:
                              (100 * active.allocations[c]) /
                                Math.max(1, t.allocation) +
                              "%",
                          }}
                        />
                      ))}
                    </div>
                    <h3>Unallocated: {money(t.unallocated)}</h3>
                    <p>
                      Technology allocation{" "}
                      {money(active.allocations.Technology)} · Projected ceiling{" "}
                      {money(cap!.projected)}
                    </p>
                    {active.allocations.Technology > cap!.projected && (
                      <p role="alert">
                        Technology allocation exceeds the projected ceiling.
                        Reduce the allocation before relying on this plan.
                      </p>
                    )}
                    {t.unallocated < 0 && (
                      <p role="alert">Plan exceeds annual capacity.</p>
                    )}
                  </section>
                )}
                {section === "planner" && (
                  <>
                    <RuleReview profile={p} onChange={update} />
                    <ScenarioTools profile={p} onChange={update} />
                  </>
                )}
                {section === "expense-checker" && (
                  <>
                    {expenseForm || (
                      <button
                        onClick={() =>
                          setExpense({
                            ...blankExpense(),
                            date: p
                              ? p.year.slice(0, 4) + "-09-01"
                              : new Date().toISOString().slice(0, 10),
                          })
                        }
                      >
                        Check a purchase
                      </button>
                    )}
                  </>
                )}
                {section === "expenses" && (
                  <section className="panel">
                    <div className="panelhead">
                      <h2>Expense ledger</h2>
                      <Button
                        onClick={() =>
                          setExpense({
                            ...blankExpense(),
                            date: p
                              ? p.year.slice(0, 4) + "-09-01"
                              : new Date().toISOString().slice(0, 10),
                          })
                        }
                      >
                        <Plus size={16} /> Add expense
                      </Button>
                    </div>
                    {expenseForm}
                    <div className="fields">
                      <label>
                        Search
                        <input
                          value={query}
                          onChange={(e) => setQuery(e.target.value)}
                        />
                      </label>
                      <label>
                        Category
                        <select
                          value={filter}
                          onChange={(e) => setFilter(e.target.value)}
                        >
                          <option>All</option>
                          {categories.map((c) => (
                            <option key={c}>{c}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Status
                        <select
                          aria-label="Expense status"
                          value={statusFilter}
                          onChange={(e) => setStatusFilter(e.target.value)}
                        >
                          {[
                            "All",
                            "Draft",
                            "Planned",
                            "Pending verification",
                            "Paid externally",
                            "Cancelled",
                          ].map((x) => (
                            <option key={x}>{x}</option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Purchase month
                        <input
                          type="month"
                          value={dateFilter}
                          onChange={(e) => setDateFilter(e.target.value)}
                        />
                      </label>
                      <label>
                        Sort
                        <select
                          aria-label="Sort expenses"
                          value={sort}
                          onChange={(e) => setSort(e.target.value)}
                        >
                          <option>Newest</option>
                          <option>Oldest</option>
                          <option>Highest amount</option>
                        </select>
                      </label>
                    </div>
                    {p.expenses
                      .filter(
                        (e) =>
                          e.name.toLowerCase().includes(query.toLowerCase()) &&
                          (filter === "All" || filter === e.category) &&
                          (statusFilter === "All" ||
                            statusFilter === e.status) &&
                          (!dateFilter || e.date.startsWith(dateFilter)),
                      )
                      .sort((a, b) =>
                        sort === "Highest amount"
                          ? b.cents - a.cents
                          : sort === "Oldest"
                            ? a.date.localeCompare(b.date)
                            : b.date.localeCompare(a.date),
                      )
                      .map((e) => (
                        <div className="entry" key={e.id}>
                          <div>
                            <b>{e.name}</b>
                            <p>
                              {e.category} · {e.status} ·{" "}
                              {/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(e.date)
                                ? format(parseISO(e.date), "MMM d, yyyy")
                                : e.date}
                            </p>
                          </div>
                          <b>{money(e.cents)}</b>
                          <details>
                            <summary>Validation details</summary>
                            {(
                              e.validation?.results || evaluate(p, e, e.id)
                            ).map((r, i) => (
                              <p key={i}>
                                {r.status} · {r.reason}
                              </p>
                            ))}
                            <p>
                              Recorded rule version{" "}
                              {e.validation?.version || "Not recorded"}
                            </p>
                            <button
                              className="ghost"
                              onClick={() =>
                                update({
                                  ...p,
                                  expenses: p.expenses.map((x) =>
                                    x.id === e.id ? revalidateExpense(p, x) : x,
                                  ),
                                })
                              }
                            >
                              Revalidate with current rules
                            </button>
                          </details>
                          <button
                            className="ghost"
                            onClick={() => setExpense(e)}
                          >
                            Edit
                          </button>
                          <button
                            className="ghost"
                            onClick={() =>
                              update({
                                ...p,
                                expenses: p.expenses.map((x) =>
                                  x.id === e.id
                                    ? { ...x, status: "Paid externally" }
                                    : x,
                                ),
                              })
                            }
                          >
                            Record paid
                          </button>
                          <button
                            className="ghost"
                            onClick={() =>
                              update({
                                ...p,
                                expenses: p.expenses.map((x) =>
                                  x.id === e.id
                                    ? { ...x, status: "Cancelled" }
                                    : x,
                                ),
                              })
                            }
                          >
                            Cancel
                          </button>
                          <ConfirmDialog
                            title="Delete expense?"
                            onConfirm={() =>
                              update({
                                ...p,
                                expenses: p.expenses.filter(
                                  (x) => x.id !== e.id,
                                ),
                              })
                            }
                          />
                        </div>
                      ))}
                    <p>
                      Recording a payment does not request reimbursement. Use
                      the official authorized system for transactions.
                    </p>
                  </section>
                )}
                {section === "funding" && (
                  <>
                    <section className="panel">
                      <h2>Award and transfers</h2>
                      <p>
                        Reference award:{" "}
                        {reference(p.kind, p.year) === null
                          ? "Not established"
                          : money(reference(p.kind, p.year)!)}
                        . Estimates are not guaranteed.
                      </p>
                      <div className="fields">
                        {moneyField(
                          "Confirmed annual award",
                          p.award,
                          (v) => update({ ...p, award: v }),
                          true,
                        )}
                        {moneyField(
                          "Starting received balance",
                          p.received,
                          (v) => update({ ...p, received: v || 0 }),
                        )}
                        {moneyField("Carryover", p.carry, (v) =>
                          update({ ...p, carry: v || 0 }),
                        )}
                        {moneyField("Prior expenditure", p.priorSpent, (v) =>
                          update({ ...p, priorSpent: v || 0 }),
                        )}
                      </div>
                      <h3>Available now: {money(t.available)}</h3>
                      <a href={sources.funding}>
                        Official installment schedule ↗
                      </a>
                      <p>
                        Scheduled transfers are not received funds. Confirm
                        carryover eligibility with the program.
                      </p>
                    </section>
                    <FundingHistory profile={p} onChange={update} />
                  </>
                )}
                {section === "checklists" && (
                  <ChecklistWorkspace profile={p} onChange={update} />
                )}
              </>
            )
          )}
          {section === "rules" && <RulesWorkspace />}
          {section === "reports" && p && (
            <ReportWorkspace profile={p} download={download} />
          )}
          {section === "settings" && (
            <section className="panel">
              <h2>Profiles and local data</h2>
              {profiles.map((x) => (
                <div className="entry" key={x.id}>
                  <b>
                    {x.nickname} {x.archived ? "(archived)" : ""}
                  </b>
                  <button
                    className="ghost"
                    onClick={() => {
                      const n = {
                        ...structuredClone(x),
                        id: uid(),
                        studentGroupId: uid(),
                        nickname: x.nickname + " copy",
                        archived: false,
                      };
                      void persist(n);
                    }}
                  >
                    Duplicate
                  </button>
                  <button
                    className="ghost"
                    onClick={() => update({ ...x, archived: !x.archived })}
                  >
                    {x.archived ? "Restore" : "Archive"}
                  </button>
                  <button
                    className="ghost"
                    onClick={() => {
                      if (confirm("Delete this profile?"))
                        void db.profiles
                          .delete(x.id)
                          .then(() =>
                            setProfiles((a) => a.filter((z) => z.id !== x.id)),
                          );
                    }}
                  >
                    Delete
                  </button>
                </div>
              ))}
              <div className="actions">
                <a className="button" href="/onboarding/">
                  New profile
                </a>
                <button
                  onClick={() =>
                    download(
                      "wallet-backup.json",
                      JSON.stringify({ version: 1, profiles }, null, 2),
                      "application/json",
                    )
                  }
                >
                  Export backup
                </button>
              </div>
              <label>
                Restore backup
                <input
                  type="file"
                  accept=".json"
                  onChange={async (e) => {
                    try {
                      const obj = backupSchema.parse(
                        JSON.parse(await e.target.files![0].text()),
                      );
                      if (confirm("Import and overwrite matching profiles?")) {
                        await db.profiles.bulkPut(obj.profiles as Profile[]);
                        const firstProfile = obj.profiles.find(
                          (profile) => !profile.archived,
                        );
                        if (firstProfile)
                          localStorage.setItem("selected", firstProfile.id);
                        location.reload();
                      }
                    } catch {
                      setNotice("Invalid backup file.");
                    }
                  }}
                />
              </label>
              <button
                className="ghost"
                onClick={() => {
                  if (confirm("Delete all local data?"))
                    void db.profiles.clear().then(() => {
                      localStorage.removeItem("selected");
                      localStorage.removeItem("theme");
                      localStorage.removeItem("initialized");
                      location.href = "/";
                    });
                }}
              >
                Delete all local data
              </button>
            </section>
          )}
          {p && t && (t.available < 0 || t.unallocated < 0) && (
            <p role="alert" className="result">
              Recorded spending or allocations exceed available funding. Review
              the funding and expense records.
            </p>
          )}
          {notice && (
            <p role="status">
              {notice}{" "}
              <button className="ghost" onClick={() => setNotice("")}>
                Dismiss
              </button>
            </p>
          )}
          <footer>
            Independent planning tool · Not affiliated with the State of Texas.
            Browser storage may be cleared; export backups regularly.
          </footer>
        </main>
      </div>
    </div>
  );
}
