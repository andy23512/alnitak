// localStorage is shared by every project on andy23512.github.io, so each
// project prefixes its keys with its own name.
export function prefixStorageKey(key: string): string {
  return `alnitak-${key}`;
}

/** The keys alnitak used before they were prefixed (they were just the store names). */
export const LEGACY_STORAGE_KEYS = [
  'lessonSetting',
  'chord',
  'airModeSetting',
  'layoutSongSetting',
  'layoutViewerKeyboardLayout',
  'deviceLayout',
  'languageSetting',
  'visibilitySetting',
  'highlightSetting',
  'miscSetting',
] as const;

/**
 * Moves data saved under an unprefixed key to its prefixed key, so settings
 * saved before the prefix existed are kept. A value already under the
 * prefixed key wins. Run it before any store is created.
 */
export function migrateLegacyStorageKeys(
  storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = localStorage,
  keys: readonly string[] = LEGACY_STORAGE_KEYS,
) {
  for (const key of keys) {
    try {
      const legacyValue = storage.getItem(key);
      if (legacyValue === null) {
        continue;
      }
      const newKey = prefixStorageKey(key);
      if (storage.getItem(newKey) === null) {
        storage.setItem(newKey, legacyValue);
      }
      storage.removeItem(key);
    } catch {
      // Storage can be unavailable (quota, private browsing, etc.); the
      // stores then just start from their defaults.
    }
  }
}
