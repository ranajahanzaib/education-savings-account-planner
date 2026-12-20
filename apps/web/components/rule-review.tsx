"use client";
import {
  evaluate,
  revalidateExpense,
} from "../../../packages/compliance-engine/src";
import { type Profile, inActiveScenario } from "../../../packages/domain/src";
import { packs } from "../../../packages/program-rules/src";
export function RuleReview({
  profile: p,
  onChange,
}: {
  profile: Profile;
  onChange: (p: Profile) => void;
}) {
  const pack = packs.find(
    (x) => x.year === p.year && x.state === (p.state || "TX"),
  );
  const plan = p.plans.find((x) => x.id === p.active);
  if (!pack || !plan)
    return <p role="alert">No verified rule pack is available.</p>;
  if (plan.version === pack.version) return null;
  const items = p.expenses.filter(
    (e) => inActiveScenario(p, e) && e.status !== "Cancelled",
  );
  return (
    <section className="panel">
      <h2>Review rule changes</h2>
      <p>
        Plan version {plan.version} · Current version {pack.version}. Review the
        results below before updating.
      </p>
      {items.map((e) => (
        <div className="rows" key={e.id}>
          <div>
            <span>{e.name}</span>
            <b>
              {evaluate(p, e, e.id)
                .map((r) => r.status)
                .join(", ")}
            </b>
          </div>
          <small>
            Previous:{" "}
            {e.validation?.results.map((r) => r.status).join(", ") ||
              "No recorded result"}
          </small>
        </div>
      ))}
      <button
        onClick={() =>
          onChange({
            ...p,
            plans: p.plans.map((x) =>
              x.id === p.active ? { ...x, version: pack.version } : x,
            ),
            expenses: p.expenses.map((e) =>
              items.some((x) => x.id === e.id) ? revalidateExpense(p, e) : e,
            ),
          })
        }
      >
        Apply reviewed rule version
      </button>
    </section>
  );
}
