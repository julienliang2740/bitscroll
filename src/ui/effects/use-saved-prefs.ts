import { useEffect } from 'preact/hooks';
import type { Prefs } from '../../core/prefs.ts';
import { savePrefs } from '../platform/saved-prefs.ts';

export function useSavedPrefs(prefs: Prefs): void {
  useEffect(() => savePrefs(prefs), [prefs]);
}
