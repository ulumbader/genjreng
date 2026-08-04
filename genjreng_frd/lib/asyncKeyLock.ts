/** Coalesce concurrent work for the same key until the first task settles. */
export class AsyncKeyLock<Key, Value> {
  private readonly active = new Map<Key, Promise<Value>>();

  run(key: Key, task: () => Promise<Value>): Promise<Value> {
    const existing = this.active.get(key);
    if (existing) return existing;

    const tracked = task()
      .finally(() => {
        if (this.active.get(key) === tracked) this.active.delete(key);
      });
    this.active.set(key, tracked);
    return tracked;
  }

  has(key: Key): boolean {
    return this.active.has(key);
  }
}
