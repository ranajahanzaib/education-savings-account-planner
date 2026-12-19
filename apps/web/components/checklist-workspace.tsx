"use client";
import type { Profile } from "../../../packages/domain/src";
import { packs, sources } from "../../../packages/program-rules/src";
export const taskGroups = {
  Application: [
    "Verify program eligibility",
    "Review application window",
    "Prepare requested documents",
    "Review educational setting requirements",
    "Complete application through official portal",
  ],
  Recertification: [
    "Confirm continuing participation",
    "Review current award",
    "Confirm educational setting",
    "Review current-year requirements",
  ],
  "Before purchase": [
    "Verify expense eligibility",
    "Verify provider approval",
    "Check category restrictions",
    "Check available funds",
    "Confirm supporting documentation",
  ],
  Recordkeeping: [
    "Record purchase date",
    "Record transaction amount",
    "Record provider",
    "Preserve supporting evidence",
    "Reference official transaction",
  ],
};
export function taskCount(p: Profile) {
  return Object.values(taskGroups)
    .flat()
    .filter((t) => p.checks[t]).length;
}
export function ChecklistWorkspace({
  profile: p,
  onChange,
}: {
  profile: Profile;
  onChange: (p: Profile) => void;
}) {
  const pack = packs.find((x) => x.year === p.year);
  return (
    <>
      <section className="panel">
        <h2>Application and documentation</h2>
        {pack?.application && (
          <p>
            Published application window {pack.application.opens} through{" "}
            {pack.application.closes}. Continuing recipients should review
            recertification.
          </p>
        )}
        <a href={sources.families}>Official family guidance ↗</a>
      </section>
      {Object.entries(taskGroups).map(([group, tasks]) => (
        <section className="panel" key={group}>
          <h2>
            {group} · {tasks.filter((t) => p.checks[t]).length}/{tasks.length}
          </h2>
          <p>
            {group === "Recordkeeping"
              ? "Recommended personal records"
              : "Review these steps with the official program."}
          </p>
          {tasks.map((t) => (
            <label className="check" key={t}>
              <input
                type="checkbox"
                checked={!!p.checks[t]}
                onChange={(e) => {
                  const checks = { ...p.checks };
                  if (e.target.checked) checks[t] = new Date().toISOString();
                  else delete checks[t];
                  onChange({ ...p, checks });
                }}
              />
              {t}
              <small>
                {p.checks[t] ? new Date(p.checks[t]).toLocaleDateString() : ""}
              </small>
            </label>
          ))}
          <button
            className="ghost"
            onClick={() => {
              if (confirm("Reset this checklist?")) {
                const checks = { ...p.checks };
                tasks.forEach((t) => delete checks[t]);
                onChange({ ...p, checks });
              }
            }}
          >
            Reset {group}
          </button>
        </section>
      ))}
      <button onClick={() => window.print()}>Print checklists</button>
    </>
  );
}
