// localStorage wrapper. The arcade serves every game from one origin, so all games
// share one localStorage: every key written here starts with STORAGE_PREFIX and
// nothing else is ever read, removed or cleared.

import { STORAGE_PREFIX } from '../game/config.js';

/**
 * @returns {{ get(key: string, fallback?: any): any, set(key: string, value: any): boolean }}
 * Values are JSON. Storage being unavailable (private mode, quota, sandboxed frame) is not an
 * error: get() returns the fallback and set() returns false.
 */
export function createStorage() {
  let store = null;
  try {
    store = globalThis.localStorage || null;
    if (store) {
      const probe = STORAGE_PREFIX + 'probe';
      store.setItem(probe, '1');
      store.removeItem(probe);
    }
  } catch (err) {
    store = null;
  }
  const memory = new Map();
  return {
    get(key, fallback = null) {
      const k = STORAGE_PREFIX + key;
      try {
        const raw = store ? store.getItem(k) : memory.get(k);
        return raw == null ? fallback : JSON.parse(raw);
      } catch (err) {
        return fallback;
      }
    },
    set(key, value) {
      const k = STORAGE_PREFIX + key;
      const raw = JSON.stringify(value);
      memory.set(k, raw);
      try {
        if (store) store.setItem(k, raw);
        return !!store;
      } catch (err) {
        return false;
      }
    },
  };
}
