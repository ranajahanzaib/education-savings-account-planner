"use client";
import { useState } from "react";
import { money } from "../../../packages/domain/src";
import { packs, sources } from "../../../packages/program-rules/src";
import { eligibility } from "../../../packages/program-rules/src/categories";
export function RulesWorkspace() {
  const [query, setQuery] = useState(""),
    [year, setYear] = useState("2026-27"),
    [category, setCategory] = useState("All"),
    [profile, setProfile] = useState("All");
  const pack = packs.find((p) => p.year === year)!;
  const other = packs.find((p) => p.year !== year)!;
  const changes = [...new Set([...pack.rules, ...other.rules].map((r) => r.id))]
    .map((id) => {
      const a = pack.rules.find((r) => r.id === id),
        b = other.rules.find((r) => r.id === id);
      return {
        id,
        status: !a
          ? "Removed"
          : !b
            ? "Added"
            : a.description !== b.description ||
                a.reference !== b.reference ||
                a.status !== b.status
              ? "Modified"
              : "Unchanged",
      };
    })
    .filter((x) => x.status !== "Unchanged");
  return (
    <section className="panel">
      <h2>Texas rule catalog</h2>
      <div className="fields">
        <label>
          Search rules
          <input value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <label>
          Academic year
          <select value={year} onChange={(e) => setYear(e.target.value)}>
            {packs.map((p) => (
              <option key={p.year}>{p.year}</option>
            ))}
          </select>
        </label>
        <label>
          Category
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option>All</option>
            {Object.keys(eligibility).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Student setting
          <select value={profile} onChange={(e) => setProfile(e.target.value)}>
            <option>All</option>
            <option value="standard">Standard</option>
            <option value="iep">Qualifying IEP</option>
            <option value="home">Homeschool</option>
          </select>
        </label>
      </div>
      <p>
        Version {pack.version} · Reviewed {pack.verified}
      </p>
      {pack.rules
        .filter(
          (r) =>
            (profile === "All" || r.profiles.some((x) => x === profile)) &&
            (r.description + r.reference)
              .toLowerCase()
              .includes(query.toLowerCase()),
        )
        .map((r) => (
          <details key={r.id}>
            <summary>
              {r.id} · {r.reference}
            </summary>
            <p>{r.description}</p>
            <p>
              {r.status} · Effective {r.effective}
            </p>
            <a href={r.source}>Official source ↗</a>
          </details>
        ))}
      <h3>Expense conditions</h3>
      {Object.entries(eligibility)
        .filter(
          ([c, v]) =>
            (category === "All" || category === c) &&
            (c + v.conditions + v.reference)
              .toLowerCase()
              .includes(query.toLowerCase()),
        )
        .map(([c, v]) => (
          <details key={c}>
            <summary>
              {c} · §{v.reference}
            </summary>
            <p>{v.conditions}</p>
            <p>Examples: {v.subcategories.join(", ")}</p>
            <a href={sources.statute}>Texas Education Code ↗</a>
          </details>
        ))}
      <h3>Funding reference</h3>
      <div className="rows">
        {[
          ["Standard", pack.awards.standard],
          ["Homeschool maximum", pack.awards.home],
          ["IEP maximum", pack.awards.iepMaximum],
        ].map(([l, v]) => (
          <div key={l}>
            <span>{l}</span>
            <b>{money(Number(v))}</b>
          </div>
        ))}
      </div>
      <p>
        Actual awards depend on eligibility and transfers. IEP amounts require
        an individual award.
      </p>
      <h3>Academic year comparison</h3>
      <p>
        Comparing {other.year} to {pack.year}
      </p>
      {changes.length ? (
        changes.map((c) => (
          <p key={c.id}>
            {c.id} · {c.status}
          </p>
        ))
      ) : (
        <p>No changes to the configured expense rules.</p>
      )}
      {other.awards.standard !== pack.awards.standard && (
        <p>
          Standard reference award modified from {money(other.awards.standard)}{" "}
          to {money(pack.awards.standard)}.
        </p>
      )}
      <p>Installment schedule status · {pack.scheduleStatus}</p>
      <a href={sources.funding}>Official schedule ↗</a>
    </section>
  );
}
