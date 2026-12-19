import { z } from "zod";
const url = z.string().url();
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const ruleSchema = z.object({
  id: z.string().min(1),
  jurisdiction: z.string().min(1),
  year: z.string().min(1),
  effective: date,
  verified: date,
  source: url,
  reference: z.string().min(1),
  description: z.string().min(1),
  profiles: z.array(z.enum(["standard", "iep", "home"])).min(1),
  status: z.enum(["verified", "manual"]),
});
export const packSchema = z.object({
  state: z.string().min(1),
  program: z.string().min(1),
  year: z.string(),
  version: z.string().min(1),
  published: date.nullable(),
  effectiveFrom: date,
  effectiveTo: date.nullable(),
  verified: date,
  rules: z.array(ruleSchema).min(1),
  categories: z.record(
    z.string(),
    z.object({
      reference: z.string(),
      conditions: z.string(),
      subcategories: z.array(z.string()).min(1),
    }),
  ),
  awards: z.object({
    standard: z.number().int().nonnegative(),
    home: z.number().int().nonnegative(),
    iepMaximum: z.number().int().nonnegative(),
  }),
  technology: z.object({
    numerator: z.number().int().positive(),
    denominator: z.number().int().positive(),
    basis: z.literal("annual transfers"),
  }),
  application: z.object({ opens: date, closes: date, source: url }).nullable(),
  installments: z.array(
    z.object({
      month: z.number().int().min(1).max(12),
      share: z.number().positive().max(100),
    }),
  ),
  scheduleStatus: z.enum(["verified", "manual"]),
  carryover: z.string(),
  related: z.string(),
  recertification: z.array(z.string()),
  sources: z.array(url).min(1),
});
export type RulePack = z.infer<typeof packSchema>;
