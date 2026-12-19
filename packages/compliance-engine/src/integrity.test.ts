import { describe, it, expect } from "vitest";
import {
  makeProfile,
  totals,
  receivedTotal,
  type Expense,
} from "../../domain/src";
import { evaluate, ceilings } from "./index";
import { backupSchema } from "../../storage/src/backup";
const base = () => ({
  ...makeProfile("A", "standard", "2026-27"),
  award: 1047400,
  received: 200000,
});
const item = (): Expense => ({
  id: "e",
  name: "Tablet",
  category: "Technology",
  subcategory: "Hardware",
  cents: 10000,
  status: "Planned",
  date: "2026-09-01",
  provider: "Test",
  approved: true,
  condition: true,
  related: false,
  relationship: "none",
  technologyEvidence: "required",
  receipt: "R1",
});
describe("integrity", () => {
  it("isolates scenarios and keeps paid spending across them", () => {
    const p = base();
    p.plans.push({ ...p.plans[0], id: "second" });
    p.expenses = [
      { ...item(), scenarioId: "initial" },
      { ...item(), id: "paid", status: "Paid externally" },
    ];
    p.active = "second";
    expect(totals(p).planned).toBe(0);
    expect(totals(p).spent).toBe(10000);
  });
  it("uses recorded transfers and excludes carry from cap", () => {
    const p = {
      ...base(),
      carry: 50000,
      fundingEntries: [
        { id: "f", date: "2026-08-01", amount: 100000, note: "Transfer" },
      ],
    };
    expect(receivedTotal(p)).toBe(300000);
    expect(ceilings(p).validated).toBe(30000);
    expect(totals(p).available).toBe(350000);
  });
  it("requires verification for duplicate receipts and unknown jurisdictions", () => {
    const p = base();
    p.expenses = [item()];
    expect(
      evaluate(p, { ...item(), id: "new" }).some((r) =>
        r.reason.includes("receipt"),
      ),
    ).toBe(true);
    expect(evaluate({ ...p, state: "CA" }, item())[0].status).toBe(
      "Requires verification",
    );
  });
  it("requires therapy coverage and education evidence", () => {
    expect(
      evaluate(base(), {
        ...item(),
        category: "Therapies",
        subcategory: "Educational therapy",
      }).some((r) => r.status === "Conditional"),
    ).toBe(true);
  });
  it("validates optional history and rejects invalid backups", () => {
    const p = {
      ...base(),
      fundingEntries: [
        { id: "f", date: "2026-08-01", amount: 100, note: "Transfer" },
      ],
    };
    expect(
      backupSchema.parse({ version: 1, profiles: [p] }).profiles[0]
        .fundingEntries,
    ).toEqual(p.fundingEntries);
    expect(
      backupSchema.safeParse({
        version: 1,
        profiles: [{ ...p, fundingEntries: [{ amount: 1.5 }] }],
      }).success,
    ).toBe(false);
  });
});
