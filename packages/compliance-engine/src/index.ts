import {
  inActiveScenario,
  receivedTotal,
  reference,
  totals,
  type Expense,
  type Profile,
} from "../../domain/src";
import { packs, statute } from "../../program-rules/src";
export function evaluate(p: Profile, e: Expense, excludeId?: string) {
  const t = totals(p);
  const results: {
    status: string;
    reason: string;
    ruleId: string;
    source: string;
    amount?: number;
    action?: string;
    threshold?: number;
    headroom?: number;
  }[] = [];
  const add = (status: string, reason: string, ruleId = "TX-359") =>
    results.push({
      status,
      reason,
      ruleId,
      source: statute,
      amount: e.cents,
      action:
        status === "Passes configured checks"
          ? "Confirm through the official program."
          : "Review the source and resolve the condition before planning.",
    });
  const pack = packs.find(
    (x) => x.year === p.year && x.state === (p.state || "TX"),
  );
  if (!pack) {
    add(
      "Requires verification",
      "No verified rule pack for this jurisdiction and academic year.",
    );
    return results;
  }
  if (!Number.isSafeInteger(e.cents) || e.cents < 0)
    add("Potentially disallowed", "Enter a nonnegative amount.");
  if (
    !e.subcategory ||
    !pack.categories[e.category]?.subcategories.includes(e.subcategory)
  )
    add(
      "Conditional",
      "Select the specific expense type and confirm its conditions.",
    );
  if (
    p.kind === "home" &&
    (e.subcategory === "Private school" || e.subcategory === "School meals")
  )
    add(
      "Requires verification",
      "Confirm this expense applies to the selected educational setting.",
    );
  if (
    e.category === "Therapies" &&
    (!e.coverageConfirmed || !e.educationalPurpose)
  )
    add(
      "Conditional",
      "Confirm educational purpose and that applicable insurance or public benefits do not cover the cost.",
    );
  if (
    e.category === "Technology" &&
    (!e.technologyEvidence || e.technologyEvidence === "unknown")
  )
    add(
      "Conditional",
      "Confirm the device is required by an education provider or vendor, or prescribed by a physician for education.",
      "TX-359-8",
    );
  if (!e.provider.trim())
    add("Requires verification", "Enter the provider name.");
  if (!e.relationship || e.relationship === "unknown")
    add(
      "Requires verification",
      "Confirm whether the provider is within the prohibited degree of relationship.",
      "TX-359-b",
    );
  if (!e.approved)
    add("Requires verification", "Confirm the provider is preapproved.");
  if (!e.condition)
    add("Conditional", "Confirm the category eligibility conditions.");
  if (e.related || e.relationship === "prohibited")
    add(
      "Potentially disallowed",
      "Payments within the prohibited third degree are not allowed. Confirm the relationship with the program.",
      "TX-359-b",
    );
  const other = p.expenses.filter(
    (x) =>
      x.id !== excludeId &&
      x.status !== "Cancelled" &&
      x.status !== "Draft" &&
      inActiveScenario(p, x),
  );
  if (e.category === "Technology") {
    const used = other
      .filter((x) => x.category === "Technology")
      .reduce((a, x) => a + x.cents, 0);
    const pack = packs.find((x) => x.year === p.year);
    const threshold = pack
      ? Math.floor(
          (receivedTotal(p) * pack.technology.numerator) /
            pack.technology.denominator,
        )
      : 0;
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
  if (
    other.some(
      (x) =>
        e.receipt.trim() &&
        x.receipt.trim().toLowerCase() === e.receipt.trim().toLowerCase(),
    )
  )
    add("Requires verification", "This receipt reference is already recorded.");
  const start = Number(p.year.slice(0, 4));
  if (e.date && (e.date < start + "-07-01" || e.date > start + 1 + "-06-30"))
    add(
      "Requires verification",
      "Confirm the purchase belongs to the selected academic year.",
    );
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
    validated: Math.floor(receivedTotal(p) / 10),
  };
}

export function revalidateExpense(p: Profile, e: Expense): Expense {
  const version = packs.find(
    (x) => x.year === p.year && x.state === (p.state || "TX"),
  )?.version;
  if (!version) return e;
  return {
    ...e,
    validationHistory: [
      ...(e.validationHistory || []),
      ...(e.validation ? [e.validation] : []),
    ],
    validation: {
      version,
      evaluatedAt: new Date().toISOString(),
      results: evaluate(p, e, e.id),
    },
  };
}
