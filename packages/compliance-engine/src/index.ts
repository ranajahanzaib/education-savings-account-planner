import {
  totals,
  type Profile,
  type Expense,
  reference,
} from "../../domain/src";
import { packs, statute } from "../../program-rules/src";
export function evaluate(p: Profile, e: Expense, excludeId?: string) {
  const t = totals(p);
  const results: {
    status: string;
    reason: string;
    ruleId: string;
    source: string;
    threshold?: number;
    headroom?: number;
  }[] = [];
  const add = (status: string, reason: string, ruleId = "TX-359") =>
    results.push({ status, reason, ruleId, source: statute });
  if (!packs.some((x) => x.year === p.year))
    add("Requires verification", "Unsupported academic year.");
  if (!Number.isSafeInteger(e.cents) || e.cents < 0)
    add("Potentially disallowed", "Enter a nonnegative amount.");
  if (!e.approved)
    add("Requires verification", "Confirm the provider is preapproved.");
  if (!e.condition)
    add("Conditional", "Confirm the category eligibility conditions.");
  if (e.related)
    add(
      "Potentially disallowed",
      "Payments within the prohibited third degree are not allowed. Confirm the relationship with the program.",
      "TX-359-b",
    );
  const other = p.expenses.filter(
    (x) =>
      x.id !== excludeId && x.status !== "Cancelled" && x.status !== "Draft",
  );
  if (e.category === "Technology") {
    const used = other
      .filter((x) => x.category === "Technology")
      .reduce((a, x) => a + x.cents, 0);
    const threshold = Math.floor(p.received / 10);
    const headroom = threshold - used - e.cents;
    if (headroom < 0)
      results.push({
        status: "Exceeds spending cap",
        reason: "Technology exceeds 10% of confirmed annual transfers.",
        ruleId: "TX-359-8",
        source: statute,
        threshold,
        headroom,
      });
  }
  const available =
    t.available +
    p.expenses
      .filter((x) => x.id === excludeId && x.status === "Paid externally")
      .reduce((a, x) => a + x.cents, 0);
  if (e.cents > available)
    add(
      "Insufficient available funding",
      "Received funds do not cover this purchase.",
    );
  if (!results.length)
    add(
      "Passes configured checks",
      "Configured checks passed; confirm through the official program.",
    );
  return results;
}
export function ceilings(p: Profile) {
  return {
    projected: Math.floor((p.award ?? reference(p.kind, p.year) ?? 0) / 10),
    validated: Math.floor(p.received / 10),
  };
}
