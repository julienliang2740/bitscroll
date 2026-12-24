import type { RefObject } from 'preact';
import { useLayoutEffect } from 'preact/hooks';
import type { Dispatch } from '../dispatch.ts';

const FAR = 80;
const STRAIGHT = 36;
const QUICK = 600;

/** A quick sideways swipe on the element turns to the next or previous chapter. */
export function useSwipe(element: RefObject<HTMLElement | null>, dispatch: Dispatch): void {
  useLayoutEffect(() => {
    const target = element.current;
    if (target === null) return undefined;
    let from: { x: number; y: number; time: number } | undefined;

    const begin = ({ touches, timeStamp }: TouchEvent) => {
      const finger = touches.length === 1 ? touches[0] : undefined;
      from = finger && { x: finger.clientX, y: finger.clientY, time: timeStamp };
    };
    const finish = ({ changedTouches, timeStamp }: TouchEvent) => {
      const finger = changedTouches[0];
      if (from === undefined || finger === undefined) return;
      const across = finger.clientX - from.x;
      const down = finger.clientY - from.y;
      const quick = timeStamp - from.time < QUICK;
      from = undefined;
      if (quick && Math.abs(across) > FAR && Math.abs(down) < STRAIGHT) dispatch({ type: 'step', by: across < 0 ? 1 : -1 });
    };

    target.addEventListener('touchstart', begin, { passive: true });
    target.addEventListener('touchend', finish, { passive: true });
    return () => {
      target.removeEventListener('touchstart', begin);
      target.removeEventListener('touchend', finish);
    };
  }, [element, dispatch]);
}
