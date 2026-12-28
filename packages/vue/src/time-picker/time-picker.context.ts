import { inject, provide, type ComputedRef, type InjectionKey, type ShallowRef } from 'vue';
import type { TimePickerEvent, TimePickerParts, TimePickerState } from '@cocokits/machines/time-picker';
import type { SegmentedFieldHandle } from '../internal/segmented-field.types';

/** What the Root gives its parts. Not exported from any entry point. */
export interface TimePickerContextValue {
  /** The segment engine of the field: the segments, their props and the hidden input. */
  readonly handle: SegmentedFieldHandle<'option'>;
  /** The state the machine reads. */
  readonly state: ComputedRef<TimePickerState>;
  /** The props of every part, from the machine. */
  readonly parts: ComputedRef<TimePickerParts>;
  /** Whether the list is open. */
  readonly open: ComputedRef<boolean>;
  /** Whether the list is in the document; the content reports it and the trigger's `aria-controls` follows. */
  readonly mounted: ShallowRef<boolean>;
  /** Counts the opens and the key moves: the list then scrolls its highlighted option into view. */
  readonly reveal: ShallowRef<number>;
  /** Whether the dismiss layer of the list is active, so Escape reaches the emits of the content. */
  readonly layerActive: ShallowRef<boolean>;
  /** The root element, `null` until it is attached. */
  readonly rootElement: Readonly<ShallowRef<HTMLElement | null>>;
  /** The trigger element, `null` until it is attached. */
  readonly triggerElement: Readonly<ShallowRef<HTMLElement | null>>;
  /** The list element, `null` while it is not in the document. */
  readonly contentElement: ShallowRef<HTMLElement | null>;
  /** The element the list lines up with: the Form field's input wrapper, else the root. */
  readonly anchorElement: ComputedRef<HTMLElement | null>;
  /** Attaches the trigger: a function ref that receives the part's component instance. */
  readonly followTrigger: (instance: unknown) => void;
  /** Sends a machine event. */
  readonly send: (event: TimePickerEvent) => void;
  /**
   * Holds back the close that a focus move would cause while a press outside is decided: the press itself closes the
   * list, or its refusal keeps it open.
   */
  readonly holdFocusOut: (held: boolean) => void;
}

const TIME_PICKER_KEY: InjectionKey<TimePickerContextValue> = Symbol('cck-time-picker');

/**
 * Gives the parts below the Root its context.
 *
 * @param context - The context of the Root.
 */
export function provideTimePicker(context: TimePickerContextValue): void {
  provide(TIME_PICKER_KEY, context);
}

/**
 * Reads the Root's context.
 *
 * @param part - The part that asks, for the error message, such as `TimePickerTrigger`.
 * @returns The context.
 * @throws When the part is not inside a `TimePickerRoot`.
 */
export function useTimePickerContext(part: string): TimePickerContextValue {
  const context = inject(TIME_PICKER_KEY, undefined);
  if (!context) throw new Error(`CocoKits: <${part}> must be placed within <TimePickerRoot>.`);
  return context;
}
