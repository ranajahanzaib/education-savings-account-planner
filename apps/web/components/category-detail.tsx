"use client";
import * as Dialog from "@radix-ui/react-dialog";
import {
  money,
  inActiveScenario,
  type Profile,
  type Category,
  totals,
} from "../../../packages/domain/src";
export function CategoryDetail({
  profile: p,
  category: c,
  color,
}: {
  profile: Profile;
  category: Category;
  color: string;
}) {
  const plan = totals(p).plan;
  const items = p.expenses.filter(
    (e) =>
      e.category === c && inActiveScenario(p, e) && e.status !== "Cancelled",
  );
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button className="legend-button">
          <i style={{ background: color }} />
          <span>{c}</span>
          <b>{money(plan.allocations[c])}</b>
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content className="dialog-content">
          <Dialog.Title>{c} breakdown</Dialog.Title>
          <Dialog.Description>
            Active plan allocation {money(plan.allocations[c])}
          </Dialog.Description>
          {items.length ? (
            items.map((e) => (
              <div className="rows" key={e.id}>
                <div>
                  <span>
                    {e.name} · {e.status}
                  </span>
                  <b>{money(e.cents)}</b>
                </div>
              </div>
            ))
          ) : (
            <p>No recorded line items in this category.</p>
          )}
          <div className="actions">
            <a className="button" href="/planner/">
              Edit plan
            </a>
            <Dialog.Close asChild>
              <button className="ghost">Close</button>
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
