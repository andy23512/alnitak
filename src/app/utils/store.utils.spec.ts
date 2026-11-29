import {
  LEGACY_STORAGE_KEYS,
  migrateLegacyStorageKeys,
  prefixStorageKey,
} from './store.utils';

describe('store utils', () => {
  beforeEach(() => localStorage.clear());
  afterAll(() => localStorage.clear());

  it('prefixes the key with the project name', () => {
    expect(prefixStorageKey('languageSetting')).toBe('alnitak-languageSetting');
  });

  describe('migrateLegacyStorageKeys', () => {
    it('moves data saved under an unprefixed key to the prefixed key', () => {
      localStorage.setItem('miscSetting', '{"a":1}');
      migrateLegacyStorageKeys();
      expect(localStorage.getItem('alnitak-miscSetting')).toBe('{"a":1}');
      expect(localStorage.getItem('miscSetting')).toBeNull();
    });

    it('moves every key alnitak used to have', () => {
      for (const key of LEGACY_STORAGE_KEYS) {
        localStorage.setItem(key, `value of ${key}`);
      }
      migrateLegacyStorageKeys();
      for (const key of LEGACY_STORAGE_KEYS) {
        expect(localStorage.getItem(prefixStorageKey(key))).toBe(
          `value of ${key}`,
        );
        expect(localStorage.getItem(key)).toBeNull();
      }
    });

    it('keeps a value that is already under the prefixed key, and still drops the old one', () => {
      localStorage.setItem('miscSetting', 'old');
      localStorage.setItem('alnitak-miscSetting', 'new');
      migrateLegacyStorageKeys();
      expect(localStorage.getItem('alnitak-miscSetting')).toBe('new');
      expect(localStorage.getItem('miscSetting')).toBeNull();
    });

    it('does nothing when nothing is saved, and leaves other keys alone', () => {
      localStorage.setItem('somethingElse', 'x');
      migrateLegacyStorageKeys();
      expect(localStorage.length).toBe(1);
      expect(localStorage.getItem('somethingElse')).toBe('x');
    });

    it('is safe to run again', () => {
      localStorage.setItem('miscSetting', 'v');
      migrateLegacyStorageKeys();
      migrateLegacyStorageKeys();
      expect(localStorage.getItem('alnitak-miscSetting')).toBe('v');
    });

    it('does not throw when storage is unavailable', () => {
      const broken = {
        getItem: () => {
          throw new Error('denied');
        },
        setItem: () => undefined,
        removeItem: () => undefined,
      };
      expect(() => migrateLegacyStorageKeys(broken)).not.toThrow();
    });
  });
});
