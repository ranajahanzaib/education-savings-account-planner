import Dexie, { type Table } from "dexie";
import type { Profile } from "../../domain/src";
class WalletDB extends Dexie {
  profiles!: Table<Profile, string>;
  settings!: Table<{ key: string; value: string }, string>;
  constructor() {
    super("esa-wallet");
    this.version(1).stores({ profiles: "id", settings: "key" });
  }
}
export const db = new WalletDB();
