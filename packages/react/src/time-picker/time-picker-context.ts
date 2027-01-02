'use client';

import { createContext, useContext, type Context, type RefObject } from 'react';
import type {
  timePickerAnatomy,
  TimePickerEvent,
  TimePickerParts,
  TimePickerState,
} from '@cocokits/machines/time-picker';
import type { ThemeAttrsByPart } from '@cocokits/shared';
import type { SegmentedFieldHandle } from '../internal/segmented-field';

/** What the Root gives its parts. */
export interface TimePickerContextValue {
  /** The segment engine of the field: the segments, their props and the hidden input. */
  readonly handle: SegmentedFieldHandle<'option'>;
  /** The state the machine reads. */
  readonly state: TimePickerState;
  /** The props of every part, from the machine. */
  readonly parts: TimePickerParts;
  /** The theme attributes of every part. */
  readonly theme: ThemeAttrsByPart<typeof timePickerAnatomy>;
  /** Whether the list is open. */
  readonly open: boolean;
  /** Whether the list must be rendered: open, or closed with its exit animation still running. */
  readonly keepMounted: boolean;
  /** The root element, `null` until it is attached. */
  readonly root: HTMLElement | null;
  /** The trigger element, `null` until it is attached. */
  readonly trigger: HTMLElement | null;
  /** The element the list lines up with: the Form field's input wrapper, else the root. */
  readonly anchor: HTMLElement | null;
  /** The list element, for the exit animation. */
  readonly contentRef: RefObject<HTMLDivElement | null>;
  /** Reports whether the list is in the document. */
  readonly setMounted: (mounted: boolean) => void;
  /** The ref callback that attaches the trigger to the Root. */
  readonly setTrigger: (node: HTMLElement | null) => void;
  /** Goes up for each request to scroll the highlighted option into view; the list answers once it is placed. */
  readonly revealTick: number;
  /** Sends a machine event; `false` when `onOpenChange` refused the open or the close. */
  readonly send: (event: TimePickerEvent) => boolean;
  /**
   * Holds the close that a focus change causes, while a press outside is being decided: a tap moves the focus before
   * the list hears of the press.
   */
  readonly holdFocusOut: (hold: boolean) => void;
}

/** The context of the Root. */
export const TimePickerContext: Context<TimePickerContextValue | null> = createContext<TimePickerContextValue | null>(
  null,
);

/**
 * Reads the Root's context.
 *
 * @param part - The part that asks, for the error message, such as `TimePicker.Trigger`.
 * @returns The context.
 * @throws When the part is not inside a `TimePicker.Root`.
 */
export function useTimePickerContext(part: string): TimePickerContextValue {
  const context = useContext(TimePickerContext);
  if (context === null) throw new Error(`CocoKits: <${part}> must be placed within <TimePicker.Root>.`);
  return context;
}
