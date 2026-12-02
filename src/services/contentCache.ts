export function createContentCache<T>(
  key: string,
  timestampKey: string,
  ttlMs: number,
  isValid: (value: unknown) => value is T
) {
  let memory: { value: T; timestamp: number } | undefined;
  let pending: Promise<T> | undefined;
  let generation = 0;

  function read(): T | undefined {
    if (memory && Date.now() - memory.timestamp < ttlMs) return memory.value;
    memory = undefined;

    try {
      const timestamp = Number(localStorage.getItem(timestampKey));
      const stored = localStorage.getItem(key);
      if (!stored || !Number.isFinite(timestamp) || timestamp <= 0 ||
          Date.now() - timestamp >= ttlMs || timestamp > Date.now()) {
        return undefined;
      }
      const value: unknown = JSON.parse(stored);
      if (!isValid(value)) return undefined;
      memory = { value, timestamp };
      return value;
    } catch (error) {
      console.warn(`Failed to read content cache ${key}:`, error);
      return undefined;
    }
  }

  function clear() {
    generation += 1;
    memory = undefined;
    pending = undefined;
    try {
      localStorage.removeItem(key);
      localStorage.removeItem(timestampKey);
    } catch (error) {
      console.warn(`Failed to clear content cache ${key}:`, error);
    }
  }

  async function get(load: () => Promise<T>): Promise<T> {
    const cached = read();
    if (cached !== undefined) return cached;

    if (!pending) {
      const currentGeneration = generation;
      const request = load().then((value) => {
        if (generation === currentGeneration) {
          const timestamp = Date.now();
          memory = { value, timestamp };
          try {
            localStorage.setItem(key, JSON.stringify(value));
            localStorage.setItem(timestampKey, String(timestamp));
          } catch (error) {
            console.warn(`Failed to persist content cache ${key}:`, error);
          }
        }
        return value;
      });
      pending = request;
    }

    const request = pending;
    try {
      return await request;
    } finally {
      if (pending === request) pending = undefined;
    }
  }

  return { get, clear };
}
