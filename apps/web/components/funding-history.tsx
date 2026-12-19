"use client";
import { useState } from "react";
import {
  cents,
  money,
  receivedTotal,
  uid,
  type Profile,
} from "../../../packages/domain/src";
import { packs } from "../../../packages/program-rules/src";
export function FundingHistory({
  profile: p,
  onChange,
}: {
  profile: Profile;
  onChange: (p: Profile) => void;
}) {
  const [error, setError] = useState("");
  const pack = packs.find((x) => x.year === p.year);
  const entries = p.fundingEntries || [];
  return (
    <section className="panel">
      <h2>Funding history</h2>
      <p>
        Record transfers or corrections to the amount received. The starting
        balance above excludes these entries.
      </p>
      <form
        className="fields"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const amount = cents(String(f.get("amount")));
          const signed = f.get("direction") === "correction" ? -amount : amount;
          if (!amount || receivedTotal(p) + signed < 0) {
            setError("Enter a positive amount within the recorded balance.");
            return;
          }
          onChange({
            ...p,
            fundingEntries: [
              ...entries,
              {
                id: uid(),
                date: String(f.get("date")),
                amount: signed,
                note: String(f.get("note")),
              },
            ],
          });
          e.currentTarget.reset();
          setError("");
        }}
      >
        <label>
          Entry type
          <select name="direction">
            <option value="transfer">Received transfer</option>
            <option value="correction">Correction to received balance</option>
          </select>
        </label>
        <label>
          Amount in dollars
          <input name="amount" type="number" min=".01" step=".01" required />
        </label>
        <label>
          Date
          <input name="date" type="date" required />
        </label>
        <label>
          Note
          <input name="note" maxLength={120} />
        </label>
        <button type="submit">Record entry</button>
      </form>
      {error && <p role="alert">{error}</p>}
      {entries.map((x) => (
        <div className="entry" key={x.id}>
          <span>
            {x.date} · {x.note || "Funding entry"}
          </span>
          <b>{money(x.amount)}</b>
          <button
            className="ghost"
            onClick={() => {
              if (confirm("Remove this funding entry?"))
                onChange({
                  ...p,
                  fundingEntries: entries.filter((e) => e.id !== x.id),
                });
            }}
          >
            Remove
          </button>
        </div>
      ))}
      <h3>Total received {money(receivedTotal(p))}</h3>
      <h3>Expected installments</h3>
      {pack?.scheduleStatus === "verified" ? (
        <>
          <p>
            Published private school schedule. Initial timing depends on
            enrollment confirmation.
          </p>
          {(p.kind === "home"
            ? [{ month: 7, share: 100 }]
            : pack.installments
          ).map((x) => (
            <div className="rows" key={x.month}>
              <div>
                <span>
                  {new Date(2026, x.month - 1, 1).toLocaleString("en", {
                    month: "long",
                  })}
                </span>
                <b>{x.share}%</b>
              </div>
            </div>
          ))}
        </>
      ) : (
        <p>Schedule requires confirmation for this academic year.</p>
      )}
    </section>
  );
}
export function MonthlyTimeline({ profile: p }: { profile: Profile }) {
  const year = Number(p.year.slice(0, 4));
  const months = Array.from({ length: 12 }, (_, i) => new Date(year, 6 + i, 1));
  return (
    <section className="panel">
      <h2>Monthly spending</h2>
      <p>Recorded spending and outstanding plans by expected purchase date.</p>
      <div className="month-grid">
        {months.map((d) => {
          const key =
            d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
          const expenses = p.expenses.filter((e) => e.date.startsWith(key));
          const paid = expenses
            .filter((e) => e.status === "Paid externally")
            .reduce((a, e) => a + e.cents, 0);
          const planned = expenses
            .filter(
              (e) =>
                e.status === "Planned" || e.status === "Pending verification",
            )
            .reduce((a, e) => a + e.cents, 0);
          return (
            <div key={key}>
              <b>{d.toLocaleString("en", { month: "short" })}</b>
              <small>Paid {money(paid)}</small>
              <small>Plan {money(planned)}</small>
            </div>
          );
        })}
      </div>
    </section>
  );
}
