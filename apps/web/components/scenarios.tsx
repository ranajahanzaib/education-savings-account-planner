"use client";
import { useState } from "react";
import {
  categories,
  emptyAlloc,
  money,
  reference,
  totals,
  uid,
  type Profile,
  type Plan,
} from "../../../packages/domain/src";
import { ceilings } from "../../../packages/compliance-engine/src";
export function ScenarioTools({
  profile: p,
  onChange,
}: {
  profile: Profile;
  onChange: (p: Profile) => void;
}) {
  const [template, setTemplate] = useState("Custom");
  function create() {
    const budget = p.award ?? reference(p.kind, p.year) ?? 0;
    const weights: Record<string, number[]> = {
      "Tuition-first": [70, 10, 0, 10, 5, 5, 0],
      "Tutoring-focused": [35, 35, 0, 15, 5, 10, 0],
      "Therapy-focused": [35, 10, 35, 10, 5, 5, 0],
      Custom: [0, 0, 0, 0, 0, 0, 0],
    };
    const allocations = emptyAlloc();
    categories.forEach(
      (c, i) =>
        (allocations[c] = Math.floor((budget * weights[template][i]) / 100)),
    );
    const plan: Plan = {
      id: uid(),
      name: template + " plan",
      allocations,
      version: "tx-2",
    };
    onChange({ ...p, plans: [...p.plans, plan], active: plan.id });
  }
  const cap = ceilings(p);
  return (
    <section className="panel">
      <h2>Scenario comparison</h2>
      <p>
        Templates are editable starting allocations. Only the active scenario
        contributes planned commitments.
      </p>
      <div className="actions">
        <label>
          New scenario
          <select
            value={template}
            onChange={(e) => setTemplate(e.target.value)}
          >
            {[
              "Custom",
              "Tuition-first",
              "Tutoring-focused",
              "Therapy-focused",
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <button onClick={create}>Create scenario</button>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Scenario</th>
              <th>Allocated</th>
              <th>Unallocated</th>
              <th>Review</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {p.plans.map((plan) => {
              const t = totals({ ...p, active: plan.id });
              const warnings = [
                ...(t.unallocated < 0 ? ["Over budget"] : []),
                ...(plan.allocations.Technology > cap.projected
                  ? ["Technology exceeds projected cap"]
                  : []),
                "Expense eligibility requires review",
              ];
              return (
                <tr key={plan.id}>
                  <th scope="row">{plan.name}</th>
                  <td>{money(t.allocation)}</td>
                  <td>{money(t.unallocated)}</td>
                  <td>{warnings.join(" · ")}</td>
                  <td>
                    <button
                      className="ghost"
                      disabled={plan.id === p.active}
                      onClick={() => onChange({ ...p, active: plan.id })}
                    >
                      {plan.id === p.active ? "Active" : "Activate"}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
