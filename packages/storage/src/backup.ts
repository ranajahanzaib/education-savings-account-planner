import { z } from "zod";
import { categories } from "../../domain/src";
const amount = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
const category = z.enum(categories as [string, ...string[]]);
const alloc = z.object(
  Object.fromEntries(categories.map((c) => [c, amount])) as Record<
    string,
    typeof amount
  >,
);
const snapshot = z.object({
  version: z.string(),
  evaluatedAt: z.string(),
  results: z.array(
    z.object({
      status: z.string(),
      reason: z.string(),
      ruleId: z.string(),
      source: z.string(),
    }),
  ),
});
const expense = z.object({
  id: z.string().min(1),
  name: z.string(),
  category,
  cents: amount,
  status: z.enum([
    "Draft",
    "Planned",
    "Pending verification",
    "Paid externally",
    "Cancelled",
  ]),
  date: z.string(),
  provider: z.string(),
  approved: z.boolean(),
  condition: z.boolean(),
  related: z.boolean(),
  receipt: z.string(),
  subcategory: z.string().optional(),
  providerVerifiedAt: z.string().optional(),
  coverageConfirmed: z.boolean().optional(),
  educationalPurpose: z.boolean().optional(),
  technologyEvidence: z.enum(["required", "prescribed", "unknown"]).optional(),
  relationship: z.enum(["none", "prohibited", "unknown"]).optional(),
  scenarioId: z.string().optional(),
  validation: snapshot.optional(),
  validationHistory: z.array(snapshot).optional(),
});
const plan = z.object({
  id: z.string().min(1),
  name: z.string(),
  allocations: alloc,
  version: z.string(),
});
const profile = z
  .object({
    id: z.string().min(1),
    nickname: z.string(),
    state: z.literal("TX").optional(),
    studentGroupId: z.string().optional(),
    kind: z.enum(["standard", "iep", "home"]),
    year: z.enum(["2026-27", "2027-28"]),
    award: amount.nullable(),
    received: amount,
    carry: amount,
    priorSpent: amount,
    fundingStatus: z
      .enum(["Estimated", "Confirmed", "Receiving transfers"])
      .optional(),
    fundingEntries: z
      .array(
        z.object({
          id: z.string(),
          date: z.string(),
          amount: z.number().int().safe(),
          note: z.string(),
        }),
      )
      .optional(),
    plans: z.array(plan).min(1),
    active: z.string(),
    expenses: z.array(expense),
    checks: z.record(z.string(), z.string()),
    archived: z.boolean(),
    demo: z.boolean().optional(),
  })
  .refine(
    (p) =>
      p.plans.some((x) => x.id === p.active) &&
      new Set(p.expenses.map((x) => x.id)).size === p.expenses.length,
  );
export const backupSchema = z
  .object({ version: z.literal(1), profiles: z.array(profile) })
  .refine(
    (b) => new Set(b.profiles.map((p) => p.id)).size === b.profiles.length,
  );
