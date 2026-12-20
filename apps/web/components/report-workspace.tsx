"use client";
import { useState } from "react";
import { ceilings, evaluate } from "../../../packages/compliance-engine/src";
import {
  categories,
  money,
  receivedTotal,
  totals,
  type Profile,
} from "../../../packages/domain/src";
import { packs, sources } from "../../../packages/program-rules/src";
import { csvCell, expenseCsv } from "../../../packages/reporting/src";
export function ReportWorkspace({
  profile: p,
  download,
}: {
  profile: Profile;
  download: (name: string, data: string, type: string) => void;
}) {
  const [report, setReport] = useState("Spend plan");
  const t = totals(p),
    cap = ceilings(p);
  const csv = () =>
    report === "Expense ledger" || report === "Compliance summary"
      ? expenseCsv(p.expenses)
      : report === "Funding history"
        ? [
            "Date,Amount cents,Note",
            ...(p.fundingEntries || []).map((x) =>
              [x.date, String(x.amount), x.note].map(csvCell).join(","),
            ),
          ].join("\n")
        : report === "Checklist"
          ? [
              "Task,Completed",
              ...Object.entries(p.checks).map((x) => x.map(csvCell).join(",")),
            ].join("\n")
          : [
              "Category,Cents",
              ...categories.map((c) =>
                [c, String(t.plan?.allocations[c] || 0)].map(csvCell).join(","),
              ),
            ].join("\n");
  return (
    <section className="panel print">
      <div className="actions">
        <label>
          Report type
          <select value={report} onChange={(e) => setReport(e.target.value)}>
            {[
              "Spend plan",
              "Expense ledger",
              "Funding history",
              "Checklist",
              "Compliance summary",
              "Scenario comparison",
            ].map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
      </div>
      <h2>{report} report</h2>
      <p>
        Texas · {p.year} · {packs.find((x) => x.year === p.year)?.version} ·{" "}
        {new Date().toLocaleDateString()}
      </p>
      {report === "Spend plan" && (
        <>
          <p>
            Profile setting · {p.kind} · Award{" "}
            {p.award === null ? "unconfirmed" : money(p.award)}
          </p>
          {categories.map((c) => (
            <div className="rows" key={c}>
              <div>
                <span>{c}</span>
                <b>{money(t.plan?.allocations[c] || 0)}</b>
              </div>
            </div>
          ))}
          <h3>Unallocated {money(t.unallocated)}</h3>
          <p>
            Technology projected ceiling {money(cap.projected)} · Current
            ceiling {money(cap.validated)}
          </p>
        </>
      )}
      {(report === "Expense ledger" ||
        report === "Compliance summary" ||
        report === "Spend plan") &&
        p.expenses.map((e) => (
          <div className="entry" key={e.id}>
            <div>
              <b>{e.name}</b>
              <p>
                {e.category} · {e.status}
              </p>
              {report !== "Expense ledger" &&
                evaluate(p, e, e.id).map((r, i) => (
                  <p key={i}>
                    {r.status} · {r.reason}
                  </p>
                ))}
            </div>
            <b>{money(e.cents)}</b>
          </div>
        ))}
      {report === "Funding history" && (
        <>
          <p>
            Total received {money(receivedTotal(p))} · Carryover{" "}
            {money(p.carry)}
          </p>
          {p.fundingEntries?.map((e) => (
            <div className="rows" key={e.id}>
              <div>
                <span>
                  {e.date} · {e.note}
                </span>
                <b>{money(e.amount)}</b>
              </div>
            </div>
          ))}
        </>
      )}
      {report === "Checklist" &&
        Object.entries(p.checks).map(([task, date]) => (
          <p key={task}>
            {task} · {date}
          </p>
        ))}
      {report === "Scenario comparison" &&
        p.plans.map((x) => {
          const s = totals({ ...p, active: x.id });
          return (
            <div className="rows" key={x.id}>
              <div>
                <span>{x.name}</span>
                <b>
                  {money(s.allocation)} allocated · {money(s.unallocated)}{" "}
                  unallocated
                </b>
              </div>
            </div>
          );
        })}
      <p>
        <a href={sources.statute}>Texas Education Code §29.359</a> ·{" "}
        <a href={sources.families}>Family guidance</a>
      </p>
      <div className="actions">
        <button onClick={() => window.print()}>Print / PDF</button>
        <button
          onClick={() =>
            download(
              report.toLowerCase().replaceAll(" ", "-") + ".csv",
              csv(),
              "text/csv",
            )
          }
        >
          Export CSV
        </button>
      </div>
    </section>
  );
}
