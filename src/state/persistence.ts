import { z } from "zod";

export type PersistKey = `zts:${string}:v${number}`;

export function load<T>(key: PersistKey, schema: z.ZodType<T>, fallback: T): T {
  if (typeof localStorage === "undefined") return fallback;
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    const result = schema.safeParse(parsed);
    if (!result.success) {
      console.warn(`[zts:persist] schema mismatch for ${key}; falling back to default`, result.error);
      return fallback;
    }
    return result.data;
  } catch (err) {
    console.warn(`[zts:persist] parse error for ${key}`, err);
    return fallback;
  }
}

export function save<T>(key: PersistKey, value: T): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn(`[zts:persist] save failed for ${key}`, err);
  }
}

export function clear(key: PersistKey): void {
  if (typeof localStorage === "undefined") return;
  localStorage.removeItem(key);
}
