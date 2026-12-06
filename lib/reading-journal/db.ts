import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { JournalBook } from "./types";

/**
 * 数字阅读手账的 IndexedDB 存储。
 * 文本量大（长书评/多书摘），localStorage 5MB 不够；图片只存 URL 不存原始数据。
 */

const DB_NAME = "reading-journal";
const DB_VERSION = 1;

interface RJDB extends DBSchema {
  books: { key: string; value: JournalBook };
  /** 杂项元数据（如阅读进度 progress: Record<bookId, page>） */
  meta: { key: string; value: unknown };
}

let dbPromise: Promise<IDBPDatabase<RJDB>> | null = null;

function getDB(): Promise<IDBPDatabase<RJDB>> {
  dbPromise ??= openDB<RJDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains("books")) db.createObjectStore("books", { keyPath: "id" });
      if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta");
    },
  });
  return dbPromise;
}

export const readingJournalDB = {
  async getAllBooks(): Promise<JournalBook[]> {
    const db = await getDB();
    return db.getAll("books");
  },

  /** 批量写入（事务内并行 put）；notes 随书籍整体存储 */
  async putBooks(books: JournalBook[]): Promise<void> {
    const db = await getDB();
    const tx = db.transaction("books", "readwrite");
    await Promise.all([...books.map((b) => tx.store.put(b)), tx.done]);
  },

  async deleteBooks(ids: string[]): Promise<void> {
    const db = await getDB();
    const tx = db.transaction("books", "readwrite");
    await Promise.all([...ids.map((id) => tx.store.delete(id)), tx.done]);
  },

  async getMeta<T>(key: string): Promise<T | undefined> {
    const db = await getDB();
    return db.get("meta", key) as Promise<T | undefined>;
  },

  async setMeta(key: string, value: unknown): Promise<void> {
    const db = await getDB();
    await db.put("meta", value, key);
  },

  /** 清空全部数据（书籍 + 元数据），「清除数据」按钮用 */
  async clearAll(): Promise<void> {
    const db = await getDB();
    const tx = db.transaction(["books", "meta"], "readwrite");
    await Promise.all([tx.objectStore("books").clear(), tx.objectStore("meta").clear(), tx.done]);
  },
};
