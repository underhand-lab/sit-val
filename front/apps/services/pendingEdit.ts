interface StoredPendingEdit<T> {
  target: string;
  value: T;
}

export function pendingEditTarget(id: string | undefined, fromId: string | null) {
  return JSON.stringify([id ?? 'new', fromId]);
}

export function readPendingEdit<T>(key: string, target: string): T | null {
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? 'null') as StoredPendingEdit<T> | null;
    return stored?.target === target ? stored.value : null;
  } catch {
    return null;
  }
}

export function savePendingEdit<T>(key: string, target: string, value: T) {
  localStorage.setItem(key, JSON.stringify({ target, value } satisfies StoredPendingEdit<T>));
}

export function takePendingEdit<T>(key: string, target: string): T | null {
  const value = readPendingEdit<T>(key, target);
  if (value) localStorage.removeItem(key);
  return value;
}
