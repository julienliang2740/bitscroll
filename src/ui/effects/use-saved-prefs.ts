import { useLayoutEffect } from 'preact/hooks';
import type { Prefs } from '../../core/prefs.ts';
import { savePrefs } from '../platform/saved-prefs.ts';

export function useSavedPrefs(prefs: Prefs): void {
  useLayoutEffect(() => savePrefs(prefs), [prefs]);
}
