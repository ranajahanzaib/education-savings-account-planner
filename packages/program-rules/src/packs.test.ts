import { describe, expect, it } from "vitest";
import { packs } from "./index";
import { packSchema, ruleSchema } from "./schema";
describe("rule packs", () => {
  it("validates unique source backed rules for each year", () => {
    for (const pack of packs) {
      expect(packSchema.safeParse(pack).success).toBe(true);
      expect(new Set(pack.rules.map((r) => r.id)).size).toBe(pack.rules.length);
      for (const rule of pack.rules) {
        expect(ruleSchema.safeParse(rule).success).toBe(true);
        expect(rule.year).toBe(pack.year);
        expect(rule.jurisdiction).toBe(pack.state);
      }
    }
  });
  it("rejects missing sources and leaves future schedules for review", () => {
    expect(
      ruleSchema.safeParse({ ...packs[0].rules[0], source: "" }).success,
    ).toBe(false);
    expect(packs[1].scheduleStatus).toBe("manual");
  });
});
