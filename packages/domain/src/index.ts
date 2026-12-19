export type Kind = "standard" | "iep" | "home";
export type Category =
  | "Tuition"
  | "Tutoring"
  | "Therapies"
  | "Materials"
  | "Transportation"
  | "Technology"
  | "Other";
export const categories: Category[] = [
  "Tuition",
  "Tutoring",
  "Therapies",
  "Materials",
  "Transportation",
  "Technology",
  "Other",
];
export type Expense = {
  id: string;
  name: string;
  category: Category;
  cents: number;
  status:
    | "Draft"
    | "Planned"
    | "Pending verification"
    | "Paid externally"
    | "Cancelled";
  date: string;
  provider: string;
  approved: boolean;
  condition: boolean;
  related: boolean;
  receipt: string;
};
export type Plan = {
  id: string;
  name: string;
  allocations: Record<Category, number>;
  version: string;
};
export type Profile = {
  id: string;
  nickname: string;
  kind: Kind;
  year: string;
  award: number | null;
  received: number;
  carry: number;
  priorSpent: number;
  plans: Plan[];
  active: string;
  expenses: Expense[];
  checks: Record<string, string>;
  archived: boolean;
  demo?: boolean;
};
export const emptyAlloc = (): Record<Category, number> =>
  Object.fromEntries(categories.map((c) => [c, 0])) as Record<Category, number>;
export const reference = (kind: Kind, year: string) =>
  kind === "home"
    ? 200000
    : kind === "iep"
      ? null
      : year === "2026-27"
        ? 1047400
        : year === "2027-28"
          ? 1067300
          : null;
export const money = (c: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(c / 100);
export function cents(s: string): number {
  if (!/^\d*(\.\d{0,2})?$/.test(s)) return 0;
  const [a, b = ""] = s.split(".");
  return Number(a || 0) * 100 + Number(b.padEnd(2, "0"));
}
export const uid = () => crypto.randomUUID();
export function makeProfile(
  nickname: string,
  kind: Kind,
  year: string,
): Profile {
  const id = uid();
  return {
    id,
    nickname: nickname || "Student",
    kind,
    year,
    award: null,
    received: 0,
    carry: 0,
    priorSpent: 0,
    plans: [
      {
        id: "initial",
        name: "Custom plan",
        allocations: emptyAlloc(),
        version: "tx-1",
      },
    ],
    active: "initial",
    expenses: [],
    checks: {},
    archived: false,
  };
}
export function totals(p: Profile) {
  const plan = p.plans.find((x) => x.id === p.active) || p.plans[0];
  const spent =
    p.priorSpent +
    p.expenses
      .filter((e) => e.status === "Paid externally")
      .reduce((a, e) => a + e.cents, 0);
  const planned = p.expenses
    .filter(
      (e) => e.status === "Planned" || e.status === "Pending verification",
    )
    .reduce((a, e) => a + e.cents, 0);
  const allocation = categories.reduce(
    (a, c) => a + (plan?.allocations[c] || 0),
    0,
  );
  const covered = categories.reduce(
    (a, c) =>
      a +
      Math.max(
        plan?.allocations[c] || 0,
        p.expenses
          .filter(
            (e) =>
              e.category === c &&
              ["Planned", "Pending verification", "Paid externally"].includes(
                e.status,
              ),
          )
          .reduce((n, e) => n + e.cents, 0),
      ),
    0,
  );
  return {
    plan,
    spent,
    planned,
    allocation,
    available: p.received + p.carry - spent,
    unallocated:
      (p.award ?? reference(p.kind, p.year) ?? 0) +
      p.carry -
      p.priorSpent -
      covered,
  };
}
