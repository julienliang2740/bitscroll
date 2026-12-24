import type { ComponentChildren } from 'preact';
import { useRef } from 'preact/hooks';
import { useModal } from './effects/use-modal.ts';

interface Props {
  readonly title: string;
  readonly isOpen: boolean;
  readonly onClose: () => void;
  /** Buttons beside the title. */
  readonly actions?: ComponentChildren;
  readonly children: ComponentChildren;
}

/** A sheet over the page. The dialog fills the screen and is its own backdrop. The card takes the focus when it opens. */
export function Card({ title, isOpen, onClose, actions, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useModal(dialog, isOpen);
  return (
    <dialog
      class="backdrop"
      ref={dialog}
      aria-label={title}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {isOpen && (
        <div class="card" tabIndex={-1} autofocus>
          <div class="card-top">
            <h2>{title}</h2>
            {actions}
            <button class="close" type="button" onClick={onClose}>
              Close
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
