import { openDB, type DBSchema, type IDBPDatabase } from "idb";

/**
 * 书影音月度记录的 IndexedDB 持久化层。
 * 取代 localStorage（5MB 配额）：正文数据 + base64 封面轻松超过配额，
 * 触顶后 QuotaExceededError 会让自动保存静默失败。
 *
 * 结构：单 kv store，key 即 Zustand persist 的 name（"monthly-journal.v1"），
 * value 为 persist 序列化后的 JSON 字符串，交由 createJSONStorage 编解码。
 * 首次读取时自动从 localStorage 迁移旧数据（旧 key 改名备份，保留回滚能力）。
 */

const DB_NAME = "monthly-journal-db";
const DB_VERSION = 1;
const STORE = "kv";
/** 与 store/useJournalStore.ts persist.name 保持一致 */
const PERSIST_KEY = "monthly-journal.v1";
/** 旧 localStorage key 迁移后的备份名（不再被读取，仅作回滚保险） */
const LS_KEY = "monthly-journal.v1";
const LS_BACKUP_KEY = "monthly-journal.v1.localStorage-backup";

interface MJDB extends DBSchema {
  kv: { key: string; value: string };
}

let dbPromise: Promise<IDBPDatabase<MJDB>> | null = null;

function getDB(): Promise<IDBPDatabase<MJDB>> {
  dbPromise ??= openDB<MJDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    },
  });
  return dbPromise;
}

/**
 * localStorage → IndexedDB 一次性迁移。
 * 成功写入 IDB 后把旧 key 改名为备份；失败静默返回（getItem 继续返回 null，
 * 用户看到的仍是空库，不会丢数据——旧 key 未动，刷新重试即可）。
 */
async function migrateFromLocalStorage(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(LS_KEY);
  if (!raw) return null;
  try {
    const db = await getDB();
    const tx = db.transaction(STORE, "readwrite");
    await Promise.all([tx.store.put(raw, PERSIST_KEY), tx.done]);
    // 迁移成功：改名备份（防止下次再被读出，同时保留手动回滚的入口）
    window.localStorage.setItem(LS_BACKUP_KEY, raw);
    window.localStorage.removeItem(LS_KEY);
    console.info("[monthly-journal] 已将 localStorage 数据迁移至 IndexedDB");
    return raw;
  } catch (err) {
    console.warn("[monthly-journal] IndexedDB 迁移失败，保留 localStorage 原数据", err);
    return null;
  }
}

/** Zustand persist 的 StateStorage 适配（异步，createJSONStorage 兼容）。 */
export const monthlyIDBStorage = {
  async getItem(name: string): Promise<string | null> {
    try {
      const db = await getDB();
      const value = (await db.get(STORE, name)) ?? null;
      if (value !== null) return value;
      // IDB 空：尝试从 localStorage 迁移（key 名与 persist name 一致时）
      if (name === PERSIST_KEY) return migrateFromLocalStorage();
      return null;
    } catch (err) {
      console.warn("[monthly-journal] IndexedDB 读取失败", err);
      return null;
    }
  },

  async setItem(name: string, value: string): Promise<void> {
    const db = await getDB();
    await db.put(STORE, value, name);
  },

  async removeItem(name: string): Promise<void> {
    const db = await getDB();
    await db.delete(STORE, name);
  },
};

/** 清空月度数据存储（诊断用；正常流程走 store 自带 reset） */
export async function clearMonthlyDB(): Promise<void> {
  const db = await getDB();
  await db.clear(STORE);
}
