import type { RefObject } from 'preact';
import { useLayoutEffect } from 'preact/hooks';

/** Opens and closes a dialog. The browser keeps focus inside while it is open and puts it back after. */
export function useModal(dialog: RefObject<HTMLDialogElement | null>, isOpen: boolean): void {
  useLayoutEffect(() => {
    if (isOpen) dialog.current?.showModal();
    else dialog.current?.close();
  }, [dialog, isOpen]);
}
