import { emptyData } from "../data";
import { mergeAppData } from "./sync";
import { LocalStorageAdapter, STORAGE_KEY, StorageAdapter, StorageAdapterState, sanitize } from "../storage";
import { AppData } from "../types";

export const BACKUP_STORAGE_KEY = "examweek.v3.backup";
const PENDING_SYNC_PREFIX = "examweek.pending.";

export class SupabaseAdapter implements StorageAdapter {
  private local = new LocalStorageAdapter();
  private listeners = new Set<(state: StorageAdapterState) => void>();
  private state: StorageAdapterState = { status: "syncing" };
  private userId: string;
  private onlineHandler?: () => void;

  constructor(userId: string) {
    this.userId = userId;
    if (typeof window !== "undefined") {
      this.onlineHandler = () => {
        void this.flushPending();
      };
      window.addEventListener("online", this.onlineHandler);
    }
  }

  private emit(next: StorageAdapterState) {
    this.state = next;
    this.listeners.forEach((fn) => fn(next));
  }

  private pendingKey() {
    return `${PENDING_SYNC_PREFIX}${this.userId}`;
  }

  private hasPending(): boolean {
    try {
      return localStorage.getItem(this.pendingKey()) === "1";
    } catch {
      return false;
    }
  }

  private setPending(pending: boolean) {
    try {
      if (pending) localStorage.setItem(this.pendingKey(), "1");
      else localStorage.removeItem(this.pendingKey());
    } catch {
      // ignore
    }
  }

  async load(): Promise<{ data: AppData; notice?: string }> {
    const localLoaded = this.local.load();
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      this.emit({ status: "offline" });
      return localLoaded;
    }

    this.emit({ status: "syncing" });
    try {
      const res = await fetch("/api/sync", { method: "GET", cache: "no-store" });
      if (!res.ok) {
        this.emit({ status: "offline" });
        return localLoaded;
      }
      const body = (await res.json()) as { data?: unknown };
      const remote = sanitize(body.data);

      if (this.hasPending()) {
        const merged = mergeAppData(localLoaded.data, remote);
        this.local.save(merged);
        void this.pushToCloud(merged);
        return { data: merged };
      }

      this.local.save(remote);
      this.emit({ status: "synced", lastSyncedAt: new Date().toISOString() });
      return { data: remote };
    } catch {
      this.emit({ status: "offline" });
      return localLoaded;
    }
  }

  async save(data: AppData): Promise<boolean> {
    const savedLocal = this.local.save(data);
    this.setPending(true);
    await this.pushToCloud(data);
    return savedLocal;
  }

  async pushToCloud(data: AppData): Promise<boolean> {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      this.emit({ status: "offline" });
      return false;
    }

    this.emit({ status: "syncing" });
    try {
      const res = await fetch("/api/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        this.emit({ status: "error", error: "Saved on this device; cloud sync will retry." });
        return false;
      }
      this.setPending(false);
      try {
        localStorage.removeItem(BACKUP_STORAGE_KEY);
      } catch {
        // ignore
      }
      this.emit({ status: "synced", lastSyncedAt: new Date().toISOString() });
      return true;
    } catch {
      this.emit({ status: "offline" });
      return false;
    }
  }

  async flushPending() {
    if (!this.hasPending()) return;
    const { data } = this.local.load();
    await this.pushToCloud(data);
  }

  clear(): void {
    this.local.clear();
    this.setPending(false);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  subscribe(listener: (state: StorageAdapterState) => void): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0 && this.onlineHandler && typeof window !== "undefined") {
        window.removeEventListener("online", this.onlineHandler);
      }
    };
  }
}

export function createBackupBeforeCloudSync(data: AppData) {
  try {
    localStorage.setItem(BACKUP_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
}

export function loadEmptyCloudFallback(): AppData {
  return emptyData();
}
