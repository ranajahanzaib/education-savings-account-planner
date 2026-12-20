import Dexie from "dexie";
import "fake-indexeddb/auto";
import { expect, it } from "vitest";
import { makeProfile } from "../../domain/src";
import { WalletDB } from "./index";
it("upgrades legacy profiles without rewriting recorded rule versions", async () => {
  const name = "migration-test";
  const old = new Dexie(name);
  old.version(1).stores({ profiles: "id", settings: "key" });
  await old.open();
  const profile = {
    ...makeProfile("Legacy", "standard", "2026-27"),
    state: undefined,
    studentGroupId: undefined,
  };
  profile.plans[0].version = "tx-1";
  await old.table("profiles").put(profile);
  old.close();
  const db = new WalletDB(name);
  await db.open();
  const restored = await db.profiles.get(profile.id);
  expect(restored?.state).toBe("TX");
  expect(restored?.studentGroupId).toBe(profile.id);
  expect(restored?.plans[0].version).toBe("tx-1");
  db.close();
  await Dexie.delete(name);
});
