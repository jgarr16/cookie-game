export interface SavedProgress {
  schemaVersion: number;
  bestScore: number;
  discoveredSecrets: string[];
  muted: boolean;
}

const DEFAULT_PROGRESS: SavedProgress = {
  schemaVersion: 1,
  bestScore: 0,
  discoveredSecrets: [],
  muted: false,
};

const STORAGE_KEY = 'paws_and_clutter_progress_v1';
const memoryFallback = new Map<string, unknown>();

function safeLocalGet<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return (memoryFallback.get(key) as T | undefined) ?? null;
  }
}

function safeLocalSet(key: string, val: unknown): void {
  memoryFallback.set(key, val);
  try {
    window.localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Sandboxed iframe without localStorage access; memoryFallback retains state.
  }
}

export async function loadProgress(): Promise<SavedProgress> {
  const storage = window.pillowfort?.storage;
  let raw: unknown = null;
  try {
    if (storage) {
      raw = await Promise.race([
        storage.get(STORAGE_KEY, null),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 500)),
      ]);
    } else {
      raw = safeLocalGet(STORAGE_KEY);
    }
  } catch {
    raw = null;
  }

  if (!raw || typeof raw !== 'object') {
    return structuredClone(DEFAULT_PROGRESS);
  }
  const obj = raw as Partial<SavedProgress>;
  return {
    schemaVersion: 1,
    bestScore: Number.isFinite(obj.bestScore) && (obj.bestScore as number) >= 0 ? (obj.bestScore as number) : 0,
    discoveredSecrets: Array.isArray(obj.discoveredSecrets)
      ? obj.discoveredSecrets.filter((x): x is string => typeof x === 'string')
      : [],
    muted: Boolean(obj.muted),
  };
}

export async function saveProgress(data: SavedProgress): Promise<void> {
  const storage = window.pillowfort?.storage;
  if (storage) {
    try {
      await storage.set(STORAGE_KEY, data);
      return;
    } catch {
      // Fallback below
    }
  }
  safeLocalSet(STORAGE_KEY, data);
}

export function registerAutoSave(getter: () => SavedProgress): () => void {
  const storage = window.pillowfort?.storage;
  if (storage?.onAutoSave) {
    return storage.onAutoSave(
      () => ({ [STORAGE_KEY]: getter() }),
      { intervalMs: 10000 }
    );
  }
  return () => {};
}

export function setTouchGamepad(
  active: boolean,
  onLook?: (dx: number, dy: number) => void
): void {
  if (!active) {
    window.pillowfort?.gamepad?.setControls(null);
    return;
  }
  window.pillowfort?.gamepad?.setControls({
    dpad: 'wasd',
    a: { label: 'Jump', key: 'Space' },
    b: { label: 'Swat', key: 'KeyE' },
    x: { label: 'Sneak', key: 'ShiftLeft' },
    y: { label: 'Meow', key: 'KeyM' },
    look: onLook,
  });
}
