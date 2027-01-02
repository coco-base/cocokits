import {
  ApplicationRef,
  DestroyRef,
  afterEveryRender,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  signal,
  untracked,
  type ElementRef,
  type Signal,
  type TemplateRef,
  type WritableSignal,
} from '@angular/core';
import {
  CckDirection,
  CckOverlayLayer,
  CckPortal,
  checkNameWhenAttached,
  closeOnLock,
  injectPartIconName,
  injectZoneBoundary,
} from '@cocokits/angular-core';
import { handleHiddenInputInvalid } from '@cocokits/angular/form-control';
import { deepActiveElement } from '@cocokits/cdk/focus';
import { trackLabelActivation, type LabelActivation } from '@cocokits/cdk/form-control';
import {
  selectAnatomy,
  transitionSelect,
  valueToFormString,
  type SelectEvent,
  type SelectState,
  type SelectTransition,
} from '@cocokits/machines/select';
import { hasAccessibleName } from '@cocokits/utils';
import type { SelectContentFocus } from './select-content';
import { mayClose, sortOptionsByDom } from './select-helpers';
import { createSelectLeave } from './select-leave';
import { createSelectOverlay } from './select-overlay';
import { createSelectState, type SelectStateController, type SelectStateInputs } from './select-state';
import type {
  CckSelectItem,
  SelectOpenChangeDetails,
  SelectOpenChangeReason,
  SelectOptionRegistration,
  SelectValueChangeReason,
} from './select-types';

/** What {@link createSelectController} reads from the Select. @internal */
export interface SelectControllerOptions<V> extends Omit<SelectStateInputs<V>, 'send'> {
  /** The value model: the controller writes the value the user chose. */
  readonly value: WritableSignal<V | null | undefined>;
  /** The registered options: the controller puts them in document order. */
  readonly options: WritableSignal<readonly SelectOptionRegistration[]>;
  /** The dirty fact of the form control. */
  readonly dirty: WritableSignal<boolean>;
  readonly disableClose: Signal<boolean>;
  readonly closePredicate: Signal<((details: SelectOpenChangeDetails) => boolean) | undefined>;
  readonly trigger: Signal<ElementRef<HTMLButtonElement> | undefined>;
  readonly listbox: Signal<TemplateRef<void> | undefined>;
  readonly hiddenInputs: Signal<readonly ElementRef<HTMLInputElement>[]>;
  readonly content: Signal<HTMLElement | null>;
  readonly search: Signal<HTMLInputElement | null>;
  readonly fieldAnchor: Signal<HTMLElement | null>;
  /** Writes `selectionChange`. */
  readonly emitChange: (value: V | null, reason: SelectValueChangeReason, event: Event | null) => void;
  /** Writes `openedChange` and `opened` or `closed`. */
  readonly emitOpen: (open: boolean) => void;
  /** Whether the user is in the control. */
  readonly focused: WritableSignal<boolean>;
  /** Reports that the user left the control. */
  readonly onBlur: () => void;
}

/** What {@link createSelectController} gives the Select and its template. @internal */
export interface SelectController<V> extends SelectStateController<V> {
  /** Hears the focus events of the list. */
  readonly contentFocus: SelectContentFocus;
  /** The text of the validation message of a blocked submit. */
  readonly validationMessage: Signal<string>;
  /** The icon of the dropdown icon part: the theme's icon when registered, else the default; the part shows it always. */
  readonly dropdownIconName: Signal<string>;
  readonly open: () => void;
  readonly close: () => void;
  readonly toggle: () => void;
  readonly restoreMount: (event: Event) => void;
  readonly onTriggerPress: (event: MouseEvent) => void;
  readonly onTriggerClick: (event: MouseEvent) => void;
  readonly onTriggerKeyDown: (event: KeyboardEvent) => void;
  readonly onTriggerBlur: (event: FocusEvent) => void;
  readonly onInvalid: (event: Event) => void;
  readonly onAutofill: (event: Event, current: string) => void;
}

/**
 * The behavior of a Select: its state, the overlay lifecycle, the machine transitions that write the value and
 * the open state, the trigger handlers and the sync with the document. Call it in an injection context, after
 * the inputs are declared.
 *
 * @param o - The inputs of the Select and the callbacks that write its outputs.
 * @returns The state signals and the handlers the template uses.
 * @internal
 */
export function createSelectController<V>(o: SelectControllerOptions<V>): SelectController<V> {
  const portal = inject(CckPortal);
  const layer = inject(CckOverlayLayer);
  const app = inject(ApplicationRef);
  const model = createSelectState<V>({ ...o, send: (event) => send(event) });
  const validationMessage = signal('');
  const revealTick = signal(0);
  let labelActivation: LabelActivation | undefined;
  let mountValue: V | null | undefined;
  let labelSnapshot = '';
  let searchWantsFocus = false;

  const overlay = createSelectOverlay({
    isOpen: model.isOpen,
    mounted: model.mounted,
    setMounted: (mounted) => {
      model.mounted.set(mounted);
    },
    trigger: o.trigger,
    focusHolder: () => leave.focusHolder(),
    holdFocusOut: (held) => {
      leave.holdFocusOut(held);
    },
    listbox: o.listbox,
    content: o.content,
    fieldAnchor: o.fieldAnchor,
    side: o.side,
    align: o.align,
    setPlacement: (placement) => {
      model.placement.set(placement);
    },
    send: (event) => send(event),
    portal,
    zone: injectZoneBoundary(),
    direction: inject(CckDirection),
    layer,
    parentLayer: inject(CckOverlayLayer, { optional: true, skipSelf: true }),
  });

  // Before the leave: the close is told first, as for every other close.
  const lock = closeOnLock({
    open: model.openState,
    locked: computed(() => !model.interactive()),
    trigger: () => o.trigger()?.nativeElement,
    close,
  });

  const leave = createSelectLeave({
    trigger: o.trigger,
    content: o.content,
    search: o.search,
    isOpen: model.isOpen,
    isDisabled: () => model.parts().trigger.disabled === true,
    onFocus: () => {
      o.focused.set(true);
    },
    onLeave: () => {
      if (o.focused()) o.onBlur();
    },
    onSearchBlur: (event) => {
      send({ type: 'LIST.DISMISS', reason: 'blur', event });
    },
  });

  inject(DestroyRef).onDestroy(() => {
    overlay.destroy();
    labelActivation?.destroy();
    model.typeahead().reset();
  });

  afterNextRender(() => {
    mountValue = o.value();
    const trigger = o.trigger()?.nativeElement;
    if (trigger) labelActivation = trackLabelActivation(trigger);
  });

  checkNameWhenAttached(
    () => o.trigger()?.nativeElement,
    (trigger) => {
      if (!hasAccessibleName(trigger)) {
        console.warn(
          'CocoKits: a Select has no accessible name. Add a <label cckLabel> with text to its FormField, ' +
            'or an aria-label, or an aria-labelledby that points to an element with text, to the <cck-select>.',
        );
      }
    },
  );

  // The browser's autofill makes the `value` of a hidden input its own: the attribute no longer shows it.
  afterRenderEffect({
    write: () => {
      const entries = model.formInputs();
      o.hiddenInputs().forEach((input, index) => {
        const entry = entries.at(index);
        if (entry !== undefined && input.nativeElement.value !== entry) input.nativeElement.value = entry;
      });
    },
  });

  // In the render that shows the list, not a frame later: the letters that the user types at once are for the search.
  afterRenderEffect({
    write: () => {
      const [open, content, search] = [model.isOpen(), o.content(), o.search()];
      if (!open || !content || !searchWantsFocus) return;
      searchWantsFocus = false;
      // The list has no place yet, so the page must not scroll to it.
      untracked(() => search?.focus({ preventScroll: true }));
    },
  });

  // The highlighted option scrolls into view at the nearest edge after a keyboard move or an open. An open waits
  // until the list is placed: before that it has no scroll box to move.
  const placed = computed(() => model.placement() !== null);
  afterRenderEffect({
    write: () => {
      revealTick();
      if (!placed()) return;
      untracked(() => {
        const key = model.highlighted();
        o.options()
          .find((option) => option.key === key)
          ?.element.scrollIntoView({ block: 'nearest' });
      });
    },
  });

  // Options registered late (an `@if`, a keyed `@for`) are in creation order; in the document they have an order.
  // The text of an option is read from the document, so a change of it asks for a new render of the labels.
  afterEveryRender({
    read: () => {
      const current = untracked(o.options);
      const snapshot = current.map((option) => option.label()).join('\u0000');
      if (snapshot !== labelSnapshot) {
        labelSnapshot = snapshot;
        model.labelVersion.update((version) => version + 1);
      }
      if (!model.mounted()) return;
      const sorted = sortOptionsByDom(current);
      if (sorted !== current) o.options.set(sorted);
    },
  });

  /** The dismissals that came while the value of a closing choice is told, else `null`. */
  let heldDismissals: SelectEvent[] | null = null;

  /** Whether the user's close may happen: `disableClose` for Escape and a press, then `closePredicate`. */
  function allowClose(reason: SelectOpenChangeReason, event: Event | null): boolean {
    return mayClose(reason, o.disableClose(), () => o.closePredicate()?.({ reason, event }) !== false);
  }

  /** Writes a value the user chose and tells the parent. */
  function commit(value: unknown, event: Event | null): void {
    o.value.set(value as V | null);
    o.dirty.set(true);
    o.emitChange(value as V | null, 'user', event);
  }

  /** Changes the open state and tells the parent, for a user event and for `open()`, `close()` and `toggle()`. */
  function setOpen(open: boolean): void {
    model.openState.set(open);
    if (open && model.isOpen()) overlay.startDismissLayer();
    else overlay.stopDismissLayer();
    o.emitOpen(open);
  }

  /** Applies the highlight and the open change of a transition. */
  function applyOpen(next: SelectTransition<CckSelectItem<V>>): void {
    if (next.highlight !== undefined) model.highlighted.set(next.highlight ?? undefined);
    // A handler that heard the value can have closed the list.
    if (next.open && next.open.open !== model.openState()) setOpen(next.open.open);
  }

  /** Holds a dismissal that comes while the value of a closing choice is told. */
  function isHeld(event: SelectEvent): boolean {
    if (!heldDismissals || event.type !== 'LIST.DISMISS') return false;
    heldDismissals.push(event);
    return true;
  }

  /**
   * Commits a choice before its close is told. A handler that hears the value can move the focus out: that dismissal
   * belongs to the same close and chooses nothing. When the close is refused, the list stays
   * open. The dismissal then closes it, and the choice stays as the user made it.
   */
  function commitChoice(next: SelectTransition<CckSelectItem<V>>, event: Event | null, refused: boolean): void {
    if (next.value === undefined) return;
    const dismissals: SelectEvent[] = [];
    if (next.open) heldDismissals = dismissals;
    try {
      commit(next.value, event);
    } finally {
      heldDismissals = null;
    }
    const dismissal = dismissals.at(0);
    if (refused && dismissal) apply(dismissal, { ...model.state(), highlighted: undefined });
  }

  /**
   * Applies an event: the close is asked of `disableClose` and `closePredicate` first, then the value is written
   * and the open state changes. A refused close in the list (`select`) still writes the value.
   *
   * @param event - What happened.
   * @param state - The state it happened in.
   * @returns Whether the event took effect, so that a refused Escape stays with the layer.
   */
  function apply(event: SelectEvent, state: SelectState<CckSelectItem<V>>): boolean {
    const next = transitionSelect(state, event);
    if (!next) return false;
    const closing = next.open && !next.open.open ? next.open.reason : undefined;
    const refused = closing !== undefined && !allowClose(closing, event.event);
    // Only a choice in the list keeps its value when the close is refused.
    if (refused && closing !== 'select') return false;
    commitChoice(next, event.event, refused);
    if (!refused) applyOpen(next);
    if (next.query !== undefined) model.query.set(next.query);
    if (next.focus !== undefined) moveFocus(next.focus, event.event?.type === 'keydown');
    // A Tab or a press outside moves the focus on after this event.
    if (closing === 'blur' || closing === 'outside-press') leave.passFocus();
    if (next.reveal) revealTick.update((tick) => tick + 1);
    return !refused;
  }

  function send(event: SelectEvent): boolean {
    return isHeld(event) || apply(event, model.state());
  }

  // The search input takes the focus when the list opens; the trigger gets it back when the list closes.
  function moveFocus(target: 'search' | 'trigger', byKey: boolean): void {
    searchWantsFocus = target === 'search';
    if (target === 'trigger') leave.returnFocus(byKey);
  }

  function open(): void {
    if (model.openState() || lock.refusesOpen()) return;
    setOpen(true);
  }

  function close(): void {
    if (model.openState()) setOpen(false);
  }

  return {
    ...model,
    contentFocus: leave.contentFocus,
    validationMessage,
    dropdownIconName: injectPartIconName(selectAnatomy.block, 'dropdownIcon'),
    open,
    close,
    toggle: () => {
      if (model.openState()) close();
      else open();
    },
    restoreMount: (event) => {
      model.blockedSubmit.set(false);
      if ((o.value() ?? null) === (mountValue ?? null)) return;
      const value = (mountValue ?? (o.multiple() ? [] : null)) as V | null;
      // An empty list stands for no value from now on, so the next reset finds nothing to change.
      mountValue = value;
      o.value.set(value);
      o.emitChange(value, 'form-reset', event);
    },
    onTriggerPress: leave.onTriggerPress,
    onTriggerClick: (event) => {
      // A click on the label of a field forwards a click to the trigger: it takes the focus and does not open.
      if (labelActivation?.consume()) {
        o.trigger()?.nativeElement.focus();
        return;
      }
      // A press that did not focus the trigger (Safari never does; Firefox when it moves focus into a frame) must
      // not open the list with the focus elsewhere: the keys and `aria-activedescendant` belong to the trigger.
      const button = o.trigger()?.nativeElement;
      const { disabled, 'aria-readonly': readonly } = model.parts().trigger;
      if (button && !disabled && !readonly && deepActiveElement(button.ownerDocument) !== button) {
        button.focus({ preventScroll: true });
      }
      model.parts().trigger.onClick(event);
    },
    onTriggerKeyDown: (event) => {
      // The dismiss layer answers Escape while the list is open, so that one intent reaches the refusals.
      if (event.key === 'Escape' && model.isOpen() && overlay.hasDismissLayer()) return;
      // The key came before the render that shows the list. It is for the search: a focus that moves in `keydown` takes
      // the letter with it.
      if (searchWantsFocus && model.isOpen()) app.tick();
      if (o.search()?.matches(':focus')) {
        model.parts().search.onKeyDown(event);
        return;
      }
      model.parts().trigger.onKeyDown(event);
    },
    onTriggerBlur: (event) => {
      // A `fieldset` can take the focus before the Select knows that it is disabled: the list closes with no choice.
      if (o.trigger()?.nativeElement.matches(':disabled')) close();
      // A press outside is being decided: the focus move it causes must not close the list on its own.
      else if (!leave.focusOutHeld()) model.parts().trigger.onBlur(event);
      model.typeahead().reset();
      if (!leave.staysInside(event)) o.onBlur();
    },
    /**
     * An invalid hidden input (a required, empty Select) sends the focus to the trigger. The event must not be
     * canceled (a canceled `invalid` lets the submit go on), and the browser focuses the invalid input right
     * after the event, so the trigger takes the focus back in the next task.
     */
    onInvalid: (event) => {
      validationMessage.set(
        handleHiddenInputInvalid(event, () => {
          o.trigger()?.nativeElement.focus();
        }),
      );
      model.blockedSubmit.set(true);
    },
    /**
     * The browser wrote into a hidden input (autofill). A single Select chooses the enabled option whose form
     * string equals the write; any other write is undone, and a multiple Select ignores it.
     */
    onAutofill: (event, current) => {
      const input = event.target as HTMLInputElement;
      const state = model.baseState();
      const match =
        o.multiple() || !model.interactive()
          ? undefined
          : o.options().find((option) => {
              const value = option.value() as CckSelectItem<V> | null | undefined;
              return !option.disabled() && value != null && valueToFormString(state, value) === input.value;
            });
      if (!match) {
        input.value = current;
        return;
      }
      const value = match.value() as CckSelectItem<V>;
      const selected = o.value() as CckSelectItem<V> | null | undefined;
      if (selected == null || !o.compareWith()(selected, value)) commit(value, event);
    },
  };
}
