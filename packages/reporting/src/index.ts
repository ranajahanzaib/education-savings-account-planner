import type { Expense } from "../../domain/src";
export function csvCell(value: string) {
  return (
    '"' +
    (/^[\s]*[=+@-]/.test(value) || /^[\t\r\n]/.test(value) ? "'" : "") +
    value.replaceAll('"', '""') +
    '"'
  );
}
export function expenseCsv(expenses: Expense[]) {
  return [
    "Description,Category,Cents,Status",
    ...expenses.map((e) =>
      [e.name, e.category, String(e.cents), e.status].map(csvCell).join(","),
    ),
  ].join("\n");
}
