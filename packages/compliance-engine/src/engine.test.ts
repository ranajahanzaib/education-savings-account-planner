import { describe, it, expect } from "vitest";
import { makeProfile, cents, totals, type Expense } from "../../domain/src";
import { evaluate, ceilings } from "./index";
import { backupSchema } from "../../storage/src/backup";
const profile = () => ({
  ...makeProfile("Test", "standard", "2026-27"),
  award: 1047400,
  received: 1047400,
});
const expense = (n: number): Expense => ({
  id: "one",
  name: "Test",
  category: "Technology",
  subcategory: "Hardware",
  relationship: "none",
  technologyEvidence: "required",
  cents: n,
  status: "Planned",
  date: "2026-09-01",
  provider: "Test",
  approved: true,
  condition: true,
  related: false,
  receipt: "",
});
describe("money and funding", () => {
  it("parses cents precisely", () => {
    expect(cents("0.29")).toBe(29);
    expect(cents("10474.00")).toBe(1047400);
  });
  it("separates transfers from carryover and projections", () => {
    const p = { ...profile(), received: 250000, carry: 100000 };
    expect(ceilings(p)).toEqual({ projected: 104740, validated: 25000 });
    expect(totals(p).available).toBe(350000);
  });
  it("releases cancelled commitments and isolates scenarios", () => {
    const p = profile();
    p.expenses = [{ ...expense(500), status: "Cancelled" }];
    p.plans.push({
      ...p.plans[0],
      id: "inactive",
      allocations: { ...p.plans[0].allocations, Tuition: 500000 },
    });
    expect(totals(p).planned).toBe(0);
    expect(totals(p).allocation).toBe(0);
  });
  it("does not double count allocations and expenses", () => {
    const p = profile();
    p.plans[0].allocations.Technology = 80000;
    p.expenses = [expense(80000)];
    expect(totals(p).unallocated).toBe(967400);
  });
});
describe("validation", () => {
  it("checks technology boundary and aggregate", () => {
    const p = profile();
    expect(evaluate(p, expense(104740))[0].status).toBe(
      "Passes configured checks",
    );
    expect(
      evaluate(p, expense(104741)).some(
        (r) => r.status === "Exceeds spending cap",
      ),
    ).toBe(true);
    p.expenses = [{ ...expense(80000), id: "other" }];
    expect(
      evaluate(p, expense(25000)).some(
        (r) => r.status === "Exceeds spending cap",
      ),
    ).toBe(true);
  });
  it("requires provider and conditions", () => {
    const r = evaluate(profile(), {
      ...expense(1),
      approved: false,
      condition: false,
      related: true,
    });
    expect(r.map((x) => x.status)).toEqual([
      "Requires verification",
      "Conditional",
      "Potentially disallowed",
    ]);
  });
  it("checks available funds and year", () => {
    const p = { ...profile(), received: 0, year: "unsupported" };
    expect(
      evaluate({ ...p, year: "2026-27" }, expense(1)).map((r) => r.status),
    ).toContain("Insufficient available funding");
    expect(evaluate(p, expense(1)).map((r) => r.status)).toContain(
      "Requires verification",
    );
  });
  it("replaces paid entries without double counting", () => {
    const p = profile();
    p.expenses = [{ ...expense(104740), status: "Paid externally" }];
    expect(evaluate(p, expense(104740), "one")[0].status).toBe(
      "Passes configured checks",
    );
  });
});
it("validates backup structure", () => {
  expect(
    backupSchema.safeParse({ version: 1, profiles: [profile()] }).success,
  ).toBe(true);
  expect(
    backupSchema.safeParse({ version: 1, profiles: [{ id: "bad" }] }).success,
  ).toBe(false);
});
