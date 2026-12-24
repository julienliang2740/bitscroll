import { useLayoutEffect } from 'preact/hooks';
import type { Reader } from '../../core/reader.ts';
import { addressOf, FIRST, samePlace } from '../../core/shelf.ts';
import type { Dispatch } from '../dispatch.ts';

/** Keeps the page address and the chapter in step, in both directions. */
export function useAddress({ shelf, place }: Reader, dispatch: Dispatch): void {
  const address = addressOf(shelf, place);
  const isFirst = samePlace(place, FIRST);

  useLayoutEffect(() => {
    const shown = location.hash.slice(1);
    const bareIsEnough = shown === '' && isFirst;
    if (shown !== address && !bareIsEnough) location.hash = address;
  }, [address, isFirst]);

  useLayoutEffect(() => {
    const arrive = () => dispatch({ type: 'arrive', address: location.hash.slice(1) });
    addEventListener('hashchange', arrive);
    return () => removeEventListener('hashchange', arrive);
  }, [dispatch]);
}
