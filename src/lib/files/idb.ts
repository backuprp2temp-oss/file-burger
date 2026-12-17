/**
 * Tiny promise wrapper around IndexedDB for chunk storage.
 *
 * Chunks are stored as Blobs (stored by reference in Chromium, so this stays
 * memory-friendly for very large files).
 */

const DB_NAME = "file-burger";
const DB_VERSION = 2;
const CHUNKS_STORE = "chunks";
const FILE_INDEX = "by_file";

export interface ChunkRecord {
  key: string; // `${fileId}:${seq}`
  fileId: string;
  seq: number;
  blob: Blob;
}

let cachedDbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (cachedDbPromise) return cachedDbPromise;
  cachedDbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("indexeddb_unavailable"));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      const store = db.objectStoreNames.contains(CHUNKS_STORE)
        ? request.transaction!.objectStore(CHUNKS_STORE)
        : db.createObjectStore(CHUNKS_STORE, { keyPath: "key" });
      if (!store.indexNames.contains(FILE_INDEX)) {
        store.createIndex(FILE_INDEX, "fileId", { unique: false });
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      const reset = () => {
        cachedDbPromise = null;
      };
      db.onclose = reset;
      db.onversionchange = () => {
        reset();
        db.close();
      };
      resolve(db);
    };
    request.onerror = () => {
      cachedDbPromise = null;
      reject(request.error ?? new Error("indexeddb_error"));
    };
  });
  return cachedDbPromise;
}

async function withStore<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(CHUNKS_STORE, mode);
    let value!: T;
    const request = fn(tx.objectStore(CHUNKS_STORE));
    request.onsuccess = () => {
      value = request.result;
    };
    request.onerror = () => reject(request.error ?? new Error("indexeddb_error"));
    tx.oncomplete = () => resolve(value);
    tx.onerror = () => reject(tx.error ?? new Error("indexeddb_error"));
    tx.onabort = () => reject(tx.error ?? new Error("indexeddb_aborted"));
  });
}

export function chunkKey(fileId: string, seq: number): string {
  return `${fileId}:${seq}`;
}

export async function putChunk(record: ChunkRecord): Promise<void> {
  await withStore("readwrite", (store) =>
    store.put(record) as unknown as IDBRequest<void>,
  );
}

export async function getAllChunks(fileId: string): Promise<Blob[]> {
  const records = await withStore<ChunkRecord[]>("readonly", (store) => {
    if (store.indexNames.contains(FILE_INDEX)) {
      return store.index(FILE_INDEX).getAll(fileId) as unknown as IDBRequest<ChunkRecord[]>;
    }
    return store.getAll() as unknown as IDBRequest<ChunkRecord[]>;
  });
  return records
    .filter((record) => record.fileId === fileId)
    .sort((a, b) => a.seq - b.seq)
    .map((record) => record.blob);
}

export async function clearFileChunks(fileId: string): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(CHUNKS_STORE, "readwrite");
    const store = tx.objectStore(CHUNKS_STORE);
    const cursorRequest = store.indexNames.contains(FILE_INDEX)
      ? store.index(FILE_INDEX).openCursor(fileId)
      : store.openCursor();
    cursorRequest.onsuccess = () => {
      const cursor = cursorRequest.result;
      if (!cursor) return;
      const record = cursor.value as ChunkRecord;
      if (record.fileId === fileId) {
        cursor.delete();
      }
      cursor.continue();
    };
    cursorRequest.onerror = () =>
      reject(cursorRequest.error ?? new Error("indexeddb_error"));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("indexeddb_error"));
    tx.onabort = () => reject(tx.error ?? new Error("indexeddb_aborted"));
  });
}

export async function clearAllChunks(): Promise<void> {
  await withStore("readwrite", (store) =>
    store.clear() as unknown as IDBRequest<void>,
  );
}

export function isIndexedDbAvailable(): boolean {
  return typeof indexedDB !== "undefined";
}
