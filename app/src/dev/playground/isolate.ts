// The playground's first import. Evaluated BEFORE any app module, so no store
// can capture the real storage.
//
// The playground is served by the same dev server, on the same origin, as the
// real editor, so without this its stores would read and write the developer's
// own settings (`image-horse-tool-v1` and friends) and their saved projects.
// So:
//   - localStorage and sessionStorage become in-memory, emptied on every reset;
//   - IndexedDB refuses to open. Nothing a lab renders should touch a project,
//     and if one ever tries, it fails loudly here rather than writing.

class MemoryStorage implements Storage {
  private map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  clear() {
    this.map.clear();
  }
  getItem(key: string) {
    return this.map.get(key) ?? null;
  }
  key(i: number) {
    return [...this.map.keys()][i] ?? null;
  }
  removeItem(key: string) {
    this.map.delete(key);
  }
  setItem(key: string, value: string) {
    this.map.set(key, String(value));
  }
}

export const playgroundStorage = new MemoryStorage();

const refuse = (): never => {
  throw new Error("The playground never opens IndexedDB (dev/playground/isolate.ts)");
};

Object.defineProperty(window, "localStorage", { configurable: true, value: playgroundStorage });
Object.defineProperty(window, "sessionStorage", { configurable: true, value: new MemoryStorage() });
Object.defineProperty(window, "indexedDB", {
  configurable: true,
  value: { open: refuse, deleteDatabase: refuse, databases: async () => [], cmp: () => 0 },
});

// The marker the production-exclusion check looks for in www-dist
// (scripts/gate/check-no-playground.mjs). Present in every playground build,
// never in the editor's.
(window as unknown as Record<string, boolean>).__IH_PLAYGROUND__ = true;
