import {
  inject,
  provide,
  type ComponentPublicInstance,
  type ComputedRef,
  type InjectionKey,
  type Ref,
  type ShallowRef,
} from 'vue';
import type { SelectEvent, SelectParts } from '@cocokits/machines/select';

/** What an item tells the Root about itself. */
export interface SelectItemRegistration<T> {
  /** The registration key, never derived from the value. */
  readonly key: string;
  /** The item element. */
  readonly element: HTMLElement;
  /** The item's value. */
  readonly value: T;
  /** Whether the item, or its group, is disabled. */
  readonly disabled: boolean;
  /** The item's own `id`, read when used. */
  readonly id: string | undefined;
  /** The text type-to-search matches: the `textValue`, else the text of the `SelectItemText`; read when used. */
  readonly text: string | undefined;
  /**
   * Runs the item's `select` listeners before the item is chosen.
   *
   * @param event - The event that chooses the item.
   * @returns Whether a listener refused the choice.
   */
  readonly select: (event: Event) => boolean;
}

/** What an option held off the document (a closed Select) tells the Root: its value and its text, for the trigger. */
export type SelectClosedRegistration<T> = Pick<SelectItemRegistration<T>, 'key' | 'value' | 'text'>;

/** The `aria-*` attributes the trigger was given; the list is named like the trigger. */
export interface SelectTriggerAria {
  readonly label: string | undefined;
  readonly labelledby: string | undefined;
  readonly describedby: string | undefined;
}

/** What the trigger needs from the Root to handle its events. */
export interface SelectTriggerHandlers {
  readonly onMousedown: (event: MouseEvent) => void;
  readonly onClick: (event: MouseEvent) => void;
  readonly onKeydown: (event: KeyboardEvent) => void;
  readonly onKeyup: (event: KeyboardEvent) => void;
  readonly onFocus: () => void;
  readonly onBlur: (event: FocusEvent) => void;
}

/** What a SelectRoot gives its parts. */
export interface SelectContextValue<T = unknown> {
  /** The props of every part, from the machine. */
  readonly parts: ComputedRef<SelectParts<T>>;
  /** Whether the list is open. */
  readonly open: ComputedRef<boolean>;
  /** Whether the list is in the document: open, or closed with its exit animation still running. */
  readonly mounted: ShallowRef<boolean>;
  /** The trigger element; `null` until it mounted. */
  readonly triggerElement: ShallowRef<HTMLElement | null>;
  /** Makes the element of this trigger instance the live `triggerElement`; `null` on unmount. */
  readonly followTrigger: (instance: ComponentPublicInstance | null) => void;
  /** The element the list lines up with: the FormField's input wrapper, else the trigger. */
  readonly anchorElement: ComputedRef<HTMLElement | null>;
  /** The list element; `null` while it is not rendered. */
  readonly contentElement: ShallowRef<HTMLElement | null>;
  /** Whether the list is force-mounted, closed and finished its exit: it stays in the document, hidden. */
  readonly keptClosed: ShallowRef<boolean>;
  /** Whether a dismiss layer of the list is active, so Escape reaches the Content emits. */
  readonly layerActive: ShallowRef<boolean>;
  /** The `multiple` fact. */
  readonly multiple: ComputedRef<boolean>;
  /** Whether the list has a search (`filter`). */
  readonly filter: ComputedRef<boolean>;
  /** The search input; `null` while it is not rendered. The Root moves the focus into it when the list opens. */
  readonly searchElement: ShallowRef<HTMLElement | null>;
  /** The element of the Select that holds the focus, else the one that gets it back when a press is refused. */
  readonly focusHolder: () => HTMLElement | null;
  /** The `form` of the Select, for a native trigger. */
  readonly form: ComputedRef<string | undefined>;
  /** Whether nothing is selected: the placeholder shows. */
  readonly empty: ComputedRef<boolean>;
  /** The value of the model, as the slot of the value part gets it. */
  readonly modelValue: ComputedRef<unknown>;
  /** The label of each selected value, in value order; none while nothing is selected. */
  readonly selectedLabels: ComputedRef<readonly string[]>;
  /** The trigger text: the label of the first selected value; the others are the count. */
  readonly valueText: ComputedRef<string>;
  /** Goes up for each request to scroll the highlighted option into view; the list answers once it is placed. */
  readonly reveal: Readonly<Ref<number>>;
  /** Hands an event of a part to the machine and applies the changes it accepts. */
  readonly send: (event: SelectEvent) => void;
  /** Tells the Root which `aria-*` the trigger was given. */
  readonly setTriggerAria: (aria: SelectTriggerAria) => void;
  /** The events of the trigger. */
  readonly trigger: SelectTriggerHandlers;
  /**
   * Holds back the close a focus move would cause while an outside press is decided: the press itself closes the
   * list (or the refusal keeps it open).
   */
  readonly holdFocusOut: (hold: boolean) => void;
  /**
   * Whether a changed value of an item matters to the Root, which must then read the item again: the two values
   * differ (`by`, else `Object.is`) and one of them is selected. An inline object that is new on every render is
   * never selected, so it starts no further render. The item always keeps its latest value.
   */
  readonly valueChangeMatters: (previous: T, next: T) => boolean;
  /** Registers (or updates) an item; returns the function that removes it. */
  readonly registerItem: (item: SelectItemRegistration<T>) => () => void;
  /**
   * Registers (or updates) an item of the closed list, which is held off the document: its text reaches the trigger and
   * nothing else. Returns the function that removes it.
   */
  readonly registerClosedItem: (item: SelectClosedRegistration<T>) => () => void;
}

/** Injection key of the select context. Not exported from any entry point. */
export const SELECT_KEY: InjectionKey<SelectContextValue> = Symbol('cck-select');

/** The group around an item. Not exported from any entry point. */
export interface SelectGroupContext {
  /** The registration key of the group (for the label id). */
  readonly key: string;
  /** Whether the group is disabled. */
  readonly disabled: ComputedRef<boolean>;
  /** The registration keys of the options of the group: with `filter`, the group hides while none of them matches. */
  readonly itemKeys: ShallowRef<readonly string[]>;
  /** An option of the group mounted; returns the function that tells the group it is gone. */
  readonly addKey: (key: string) => () => void;
}

/** Injection key of the group context. Not exported from any entry point. */
export const SELECT_GROUP_KEY: InjectionKey<SelectGroupContext> = Symbol('cck-select-group');

/**
 * Set to `true` around the list of a closed Select, which is held off the document. Its parts register nothing the
 * open list uses. Not exported from any entry point.
 */
export const SELECT_CLOSED_KEY: InjectionKey<boolean> = Symbol('cck-select-closed');

/** What an item gives its text part. Not exported from any entry point. */
export interface SelectItemContext {
  /** The registration key of the item. */
  readonly key: string;
  /** The item's own `id`, read when used. */
  readonly itemId: () => string | undefined;
  /** A description part mounted; returns the function that tells the item it is gone. */
  readonly describe: () => () => void;
  /** Tells the item which element holds its text; `null` on unmount. */
  readonly setTextElement: (element: HTMLElement | null) => void;
  /** Tells the item that its text part rendered again, so the trigger can read the new text. */
  readonly textChanged: () => void;
  /** Whether the item is selected: its indicator then holds its icon. */
  readonly selected: ComputedRef<boolean>;
}

/** Injection key of the item context. Not exported from any entry point. */
export const SELECT_ITEM_KEY: InjectionKey<SelectItemContext> = Symbol('cck-select-item');

/**
 * The context of the nearest SelectRoot.
 *
 * @param part - The name of the calling part, for the error.
 * @returns The context.
 * @throws When the part is used outside a SelectRoot.
 */
export function useSelectContext<T>(part: string): SelectContextValue<T> {
  const context = inject(SELECT_KEY, undefined);
  if (!context) throw new Error(`CocoKits: <${part}> must be used inside <SelectRoot>.`);
  return context;
}

/**
 * Provides the context of a SelectRoot. The context of a Select of `T` is read by the parts as one of `unknown`,
 * so it is passed as `unknown` here and the one cast sits in this file.
 *
 * @param context - The context, built by the SelectRoot.
 */
export function provideSelect(context: unknown): void {
  provide(SELECT_KEY, context as SelectContextValue);
}
