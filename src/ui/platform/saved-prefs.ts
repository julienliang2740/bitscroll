import { readPrefs, type Prefs } from '../../core/prefs.ts';

const KEY = 'bitscroll:prefs:v1';

export function loadPrefs(): Prefs {
  return readPrefs(withStorage((storage) => storage.getItem(KEY)));
}

export function savePrefs(prefs: Prefs): void {
  withStorage((storage) => {
    storage.setItem(KEY, JSON.stringify(prefs));
    return null;
  });
}

/** A browser may refuse storage, for example in private browsing. Settings then last as long as the tab. */
function withStorage(read: (storage: Storage) => string | null): string | null {
  try {
    return read(localStorage);
  } catch {
    return null;
  }
}
