import { useLayoutEffect } from 'preact/hooks';
import { keyAction } from '../../core/keys.ts';
import type { Reader } from '../../core/reader.ts';
import type { Dispatch } from '../dispatch.ts';

export function useKeyboard(reader: Reader, dispatch: Dispatch): void {
  useLayoutEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const action = keyAction(reader, event.key);
      if (action === undefined) return;
      event.preventDefault();
      dispatch(action);
    };
    document.addEventListener('keydown', press);
    return () => document.removeEventListener('keydown', press);
  }, [reader, dispatch]);
}
