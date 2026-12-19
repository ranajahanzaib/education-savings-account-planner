import Dexie, { type Table } from "dexie";
import type { Profile } from "../../domain/src";
export class WalletDB extends Dexie {
  profiles!: Table<Profile, string>;
  settings!: Table<{ key: string; value: string }, string>;
  constructor(name = "esa-wallet") {
    super(name);
    this.version(1).stores({ profiles: "id", settings: "key" });
    this.version(2)
      .stores({ profiles: "id", settings: "key" })
      .upgrade(async (tx) => {
        await tx
          .table("profiles")
          .toCollection()
          .modify((p: Profile) => {
            p.state ||= "TX";
            p.studentGroupId ||= p.id;
            for (const expense of p.expenses)
              if (!expense.scenarioId && expense.status !== "Paid externally")
                expense.scenarioId = p.plans[0]?.id;
          });
      });
  }
}
export const db = new WalletDB();

// Keep pending writes across a refresh until IndexedDB confirms them.
const journalKey = "esa-pending-writes";
export async function saveProfile(profile: Profile) {
  const pending: Record<string, Profile> = JSON.parse(
    sessionStorage.getItem(journalKey) || "{}",
  );
  pending[profile.id] = profile;
  const serialized = JSON.stringify(pending);
  sessionStorage.setItem(journalKey, serialized);
  await db.profiles.put(profile);
  const latest: Record<string, Profile> = JSON.parse(
    sessionStorage.getItem(journalKey) || "{}",
  );
  if (JSON.stringify(latest[profile.id]) === JSON.stringify(profile)) {
    delete latest[profile.id];
    sessionStorage.setItem(journalKey, JSON.stringify(latest));
  }
}
export async function recoverPendingWrites() {
  const pending: Record<string, Profile> = JSON.parse(
    sessionStorage.getItem(journalKey) || "{}",
  );
  if (Object.keys(pending).length) {
    await db.profiles.bulkPut(Object.values(pending));
    sessionStorage.removeItem(journalKey);
  }
}
