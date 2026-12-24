import type { RefObject } from 'preact';
import { useLayoutEffect } from 'preact/hooks';
import type { Prefs } from '../../core/prefs.ts';
import type { Selection } from '../../core/selection.ts';

type Element<T extends HTMLElement = HTMLElement> = RefObject<T | null>;

/** Scrolls the selected line back into view whenever a new selection or setting may have moved it out. */
export function useKeepLineInView(line: Element<HTMLLIElement>, isSelected: boolean, selection: Selection | undefined, prefs: Prefs): void {
  useLayoutEffect(() => {
    if (isSelected) line.current?.scrollIntoView({ block: 'nearest' });
  }, [line, isSelected, selection, prefs]);
}

/** Shows the active rung after each selection. */
export function useKeepRungInView(rung: Element<HTMLLIElement>, isActive: boolean, selection: Selection | undefined): void {
  useLayoutEffect(() => {
    if (isActive) rung.current?.scrollIntoView({ block: 'nearest' });
  }, [rung, isActive, selection]);
}

/** Starts the panel at its top after each selection of something new, rather than of a wider rung. */
export function useStartAtTop(panel: Element, selection: Selection | undefined): void {
  useLayoutEffect(() => {
    if (selection?.kind !== 'character' || selection.rung === 0) panel.current?.scrollTo({ top: 0 });
  }, [panel, selection]);
}
