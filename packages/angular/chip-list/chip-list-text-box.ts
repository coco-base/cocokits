import {
  afterRenderEffect,
  computed,
  HostAttributeToken,
  inject,
  signal,
  untracked,
  type ElementRef,
  type Signal,
  type WritableSignal,
} from '@angular/core';
import { moveFocusInFrame } from '@cocokits/cdk/focus';

/** The place of the text box in a Chip list, which a full list does not render. */
export interface ChipListTextBox {
  /** The text the user types, which is no chip yet. */
  readonly draft: WritableSignal<string>;
  /** Sets the draft; the element too, as the signal may not change. */
  readonly setDraft: (text: string) => void;
  /** Whether to render the text box. */
  readonly shown: Signal<boolean>;
  /** The `role` and the `tabindex` the author wrote on the list. A full list has its own. */
  readonly own: { readonly role: string | null; readonly tabindex: string | null };
  /** The text box element, while it is rendered. */
  readonly input: () => HTMLInputElement | undefined;
  /** What takes the focus: the text box, else the root of a full list. A disabled root takes nothing. */
  readonly home: () => HTMLElement | null;
  /** Moves the focus to {@link home}. */
  readonly takeFocus: () => void;
}

/**
 * Renders the text box while the list is not full. A text box with the focus stays for one more render, so the focus
 * moves to the root before it goes and never leaves the list. Call it in an injection context.
 *
 * @param host - The list element.
 * @param input - The text box, while it is rendered.
 * @param isFull - Whether the list is full. It is read after construction.
 * @returns Whether to render the text box, and what takes the focus.
 */
export function createTextBox(
  host: HTMLElement,
  input: Signal<ElementRef<HTMLInputElement> | undefined>,
  isFull: () => boolean,
): ChipListTextBox {
  const draft = signal('');
  const held = signal(false);
  const element = (): HTMLInputElement | undefined => untracked(input)?.nativeElement;
  const root = (): HTMLElement | null => (host.hasAttribute('data-disabled') ? null : host);
  const home = (): HTMLElement | null => element() ?? root();
  afterRenderEffect({
    mixedReadWrite: () => {
      const full = isFull();
      const box = element();
      if (full && box && (box.getRootNode() as Document | ShadowRoot).activeElement === box) root()?.focus();
      held.set(!full);
    },
  });
  return {
    draft,
    setDraft: (text) => {
      draft.set(text);
      const box = element();
      if (box) box.value = text;
    },
    shown: computed(() => !isFull() || held()),
    own: {
      role: inject(new HostAttributeToken('role'), { optional: true }),
      tabindex: inject(new HostAttributeToken('tabindex'), { optional: true }),
    },
    input: element,
    home,
    takeFocus: () => {
      moveFocusInFrame(home());
    },
  };
}
