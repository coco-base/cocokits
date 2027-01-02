'use client';

import {
  isValidElement,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type FocusEvent,
  type KeyboardEvent,
  type ReactElement,
  type Ref,
} from 'react';
import {
  addChipListValue,
  chipListAnatomy,
  getChipListBackspaceTarget,
  getChipListFocusAfterRemove,
  getChipListProps,
  getChipListRemoveKey,
  isChipListAddKey,
  isChipListFull,
  isSameChipListValue,
  removeChipListValue,
  splitChipListText,
  toggleChipListItem,
  type ChipListEntry,
  type ChipListValue,
} from '@cocokits/machines/chip-list';
import { formFieldStateAttrs } from '@cocokits/machines/form-field';
import { findFormOwner } from '@cocokits/cdk/form-control';
import { toReactProps, useFormParticipation, useThemeAttrs } from '@cocokits/react-core';
import { Chip } from '../chip';
import type { AutocompleteHostInput } from '../internal/autocomplete-host';
import { ChipListContext, type ChipListLink } from '../internal/chip-list-context';
import { isDevelopment } from '../internal/dev';
import { useFormFieldContext } from '../internal/form-field-context';
import { FormHiddenInputs } from '../internal/form-hidden-inputs';
import { hasContent } from '../internal/has-content';
import { isLocked } from '../internal/is-locked';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderContainerRoot } from '../internal/render-container-root';
import { useControllableState } from '../internal/use-controllable-state';
import { useControlClaim, useControlReport } from '../internal/use-field-control';
import { heardBlurProps, useFocusedFact } from '../internal/use-focused-fact';
import { useControlHandle } from '../internal/use-control-handle';
import { useMergedRef } from '../internal/use-merged-ref';
import { useUnnamedWarning } from '../internal/use-unnamed-warning';
import { addChipListPieces, getPastedPieces, isTypedDelimiter } from './chip-list-add';
import { useChipListConfig } from './chip-list-config';
import { getChipPosition, getListChips, hasRemoveButton } from './chip-list-dom';
import type {
  ChipListChangeDetails,
  ChipListChangeReason,
  ChipListProps,
  ChipListRenderProps,
} from './chip-list.types';
import { ChipListTextBox } from './chip-list-text-box';
import { useChipListFocus, useTextBoxPresence } from './use-chip-list-focus';
import { useChipListSuggestions } from './use-chip-list-suggestions';
import { useChipsChange } from './use-chips-change';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = [...formFieldStateAttrs];

const NO_VALUES: readonly never[] = [];

const NAME_FIX =
  'Put the list in a FormField with a Label, or add an aria-label, or an aria-labelledby that points to an element with text.';

function ChipListImpl<T extends ChipListEntry = string>({
  value,
  defaultValue,
  onValueChange,
  name,
  form,
  addOnBlur: addOnBlurProp,
  addOnPaste: addOnPasteProp,
  delimiter: delimiterProp,
  max: maxProp,
  placeholder,
  id,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': ariaDescribedBy,
  disabled,
  readOnly,
  required,
  hidden,
  invalid,
  pending,
  touched,
  dirty,
  submitted,
  render,
  ref,
  children,
  ...rest
}: ChipListProps<T>): ReactElement {
  const { addOnBlur, addOnPaste, delimiter, max } = useChipListConfig({
    addOnBlur: addOnBlurProp,
    addOnPaste: addOnPasteProp,
    delimiter: delimiterProp,
    max: maxProp,
  });
  // The list draws its chips only while none is written inside it.
  const written = hasContent(children);
  const themeAttrs = useThemeAttrs(chipListAnatomy);
  const field = useFormFieldContext();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const elementRef = isValidElement<{ ref?: Ref<HTMLElement> }>(render) ? render.props.ref : undefined;
  const rootElement = useRef<HTMLElement | null>(null);
  const [mountValue] = useState(() => value ?? defaultValue ?? NO_VALUES);
  const [list, setList] = useControllableState<ChipListValue<T>, ChipListChangeDetails>({
    value,
    defaultValue: defaultValue ?? NO_VALUES,
    onChange: onValueChange,
    name: 'ChipList value',
  });
  const [draft, setDraft] = useState('');
  const draftRef = useRef('');
  const [touchedState, setTouchedState] = useState(false);
  const [dirtyState, setDirtyState] = useState(false);
  // A blocked submit: the browser found a hidden input invalid. The list then counts as invalid and submitted.
  const [blocked, setBlocked] = useState(false);
  const pressTarget = useCallback(() => inputRef.current, []);
  // The root holds the claim: the text box of the list comes and goes.
  const primary = useControlClaim(
    field,
    rootElement,
    'This list gets no generated id and no description from the field, and its state does not reach the field.',
    pressTarget,
  );

  const updateDraft = (text: string): void => {
    draftRef.current = text;
    setDraft(text);
  };

  const participation = useFormParticipation({
    elementRef: rootElement,
    getForm: () => rootElement.current && findFormOwner(rootElement.current, form),
    onReset: (event) => {
      updateDraft('');
      // The browser may have put an older text back.
      if (inputRef.current !== null) inputRef.current.value = '';
      setTouchedState(false);
      setDirtyState(false);
      setBlocked(false);
      if (!isSameChipListValue(list, mountValue)) setList(mountValue, { reason: 'form-reset', event });
    },
  });

  // Clears the facts the list tracks. The values and the text stay, and nobody is told about a change.
  const reset = (): void => {
    setTouchedState(false);
    setDirtyState(false);
    setBlocked(false);
    participation.clearSubmitted();
  };
  const isDisabled = disabled === true || participation.fieldsetDisabled;
  // A removed chip can hold the focus. The text box takes it, or the visit ends when the text box cannot.
  const [focused, setFocused] = useFocusedFact(field, isDisabled, rootElement, undefined, true);

  const parts = getChipListProps(
    {
      value: list,
      draft,
      placeholder,
      id,
      ariaDescribedBy,
      name,
      disabled: isDisabled,
      readOnly,
      required,
      form,
      max,
      ariaLabel,
      ariaLabelledBy,
      invalid: invalid === true || blocked,
      pending,
      touched: touched ?? touchedState,
      dirty: dirty ?? dirtyState,
      submitted: (submitted ?? participation.submitted) || blocked,
      focused,
      hidden,
    },
    field ? { ids: primary ? field.ids : undefined, state: field.own, hasLabel: field.hasLabel } : undefined,
  );
  const [hasTextBox, namedRef] = useTextBoxPresence(parts.full, inputRef, rootElement);
  useControlReport(field, rootElement, primary, parts.control);
  const hostedInput: AutocompleteHostInput = {
    id: parts.input.id,
    'aria-required': parts.input['aria-required'],
    'aria-invalid': parts.input['aria-invalid'],
    'aria-describedby': parts.input['aria-describedby'],
    disabled: parts.input.disabled,
    readOnly: parts.input.readonly,
  };
  useUnnamedWarning('ChipList', namedRef, {
    level: 'error',
    fix: NAME_FIX,
    key: [ariaLabel, ariaLabelledBy].join('|'),
  });

  const focus = useChipListFocus(
    inputRef,
    rootElement,
    parts.control.readOnly === true && parts.control.disabled !== true,
  );
  const handleRef = useControlHandle({ reset, focus: focus.focusInput });
  const rootRef = useMergedRef<HTMLElement>(
    ref,
    elementRef,
    useMergedRef<HTMLElement>(rootElement, handleRef, undefined),
  );

  const commit = (next: ChipListValue<T>, event: Event | null, reason: ChipListChangeReason): void => {
    if (next === list) return;
    setDirtyState(true);
    setBlocked(false);
    setList(next, { reason, event });
  };

  // A full list adds nothing and keeps the text for when there is room again.
  const add = (text: string, event: Event): void => {
    if (isChipListFull(list, max)) return;
    updateDraft('');
    commit(addChipListValue(list, text, max), event, 'add');
  };

  const remove = (chip: HTMLElement): void => {
    const event = focus.takeActivation();
    // A full list gets its text box back with the commit.
    if (hasTextBox) focus.focusInput();
    else focus.focusAfterCommit('input');
    commit(removeChipListValue(list, getChipPosition(chip)), event, 'remove');
  };

  const toggle = (chip: HTMLElement, event: Event | null): void => {
    const next = toggleChipListItem(list, getChipPosition(chip));
    if (next === list) return;
    setDirtyState(true);
    setList(next, { reason: 'toggle', event });
  };

  const getSelected = useCallback(
    (chip: HTMLElement): boolean | undefined => {
      const entry = list[getChipPosition(chip)];
      return typeof entry === 'object' ? entry.selected : undefined;
    },
    [list],
  );

  // Backspace or Delete on a chip removes it, only while it shows its remove button, and moves the focus to a
  // neighbour chip, else to the text box. The keys read the chips as rendered, in both modes.
  const onChipKeyDown = (chip: HTMLElement, event: KeyboardEvent<HTMLElement>): void => {
    const key = getChipListRemoveKey(event.nativeEvent);
    if (key === null || !(event.target instanceof HTMLButtonElement) || !hasRemoveButton(chip)) return;
    const index = getChipPosition(chip);
    const next = removeChipListValue(list, index);
    if (next === list) return;
    event.preventDefault();
    focus.focusAfterCommit(getChipListFocusAfterRemove(focus.readEntries(), index, key));
    commit(next, event.nativeEvent, 'remove');
  };

  const onChipsChange = useChipsChange(written);
  const link: ChipListLink = {
    disabled: parts.chipDisabled,
    remove,
    toggle,
    getSelected,
    onChipsChange,
    keyDown: onChipKeyDown,
  };

  const suggestions = useChipListSuggestions<T>({
    list,
    draft,
    input: hostedInput,
    isLocked: isLocked(disabled, readOnly, field),
    root: rootElement,
    field,
    max,
    setDraft: updateDraft,
    commit,
  });

  /** Backspace with no text moves the focus to the last chip. Returns whether it did. */
  const focusLastChip = (event: KeyboardEvent<HTMLElement>, text: string): boolean => {
    const last = getChipListBackspaceTarget(event.nativeEvent, text, focus.readEntries());
    if (last === null) return false;
    event.preventDefault();
    focus.focusChip(last);
    return true;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    const text = event.currentTarget.value;
    if (focusLastChip(event, text)) return;
    if (!isChipListAddKey(event.nativeEvent) || parts.chipDisabled || text.trim() === '') return;
    if (suggestions.takesEnter(event)) return;
    event.preventDefault();
    add(text, event.nativeEvent);
  };

  // Typing the delimiter adds every piece before the last one, in order; the last piece stays in the text box.
  const onInput = (event: ChangeEvent<HTMLInputElement>): void => {
    const text = event.currentTarget.value;
    const native = event.nativeEvent;
    if (parts.chipDisabled || isChipListFull(list, max) || !isTypedDelimiter(native, delimiter)) {
      updateDraft(text);
      return;
    }
    const pieces = splitChipListText(text, delimiter);
    updateDraft(pieces[pieces.length - 1] ?? '');
    commit(addChipListPieces(list, pieces.slice(0, -1), max), native, 'add');
  };

  // A paste into a list that can add is split into chips, as one change; the text in the box stays.
  const onPaste = (event: ClipboardEvent<HTMLInputElement>): void => {
    if (!addOnPaste || parts.chipDisabled || isChipListFull(list, max)) return;
    event.preventDefault();
    const pieces = getPastedPieces(event.clipboardData.getData('text/plain'), delimiter);
    commit(addChipListPieces(list, pieces, max), event.nativeEvent, 'add');
  };

  const onInputBlur = (event: FocusEvent<HTMLInputElement>): void => {
    const text = event.currentTarget.value;
    // Not `chipDisabled`: a list that lost the focus because it was disabled still adds its text, as after Tab.
    if (addOnBlur && parts.control.readOnly !== true && text.trim() !== '') add(text, event.nativeEvent);
  };

  // Development only, after the render has settled: written chips must match the values in number.
  const warned = useRef(false);
  useEffect(() => {
    if (!written || warned.current || !isDevelopment()) return;
    const chipCount = getListChips(rootElement.current).length;
    if (chipCount === list.length) return;
    warned.current = true;
    console.warn(
      `CocoKits: a Chip list has ${String(list.length)} values and ${String(chipCount)} chips. Write one chip per value, in the same order, and bind the value.`,
    );
  });

  const onInvalid = (): void => {
    setBlocked(true);
    // The browser focuses the invalid input right after the event, so the text box takes the focus back after it.
    focus.focusInput();
    setTimeout(focus.focusInput, 0);
  };

  const root = mergeProps(
    {
      ...themeAttrs.root,
      ...toReactProps(parts.root),
      ref: rootRef,
      ...heardBlurProps,
      onClickCapture: (event: { nativeEvent: Event }) => {
        focus.rememberActivation(event.nativeEvent);
      },
      onFocus: (event: FocusEvent<HTMLElement>) => {
        setFocused(true);
        focus.rememberFocus(event.target);
      },
      // The root of a full list takes the place of its text box.
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        if (event.target === event.currentTarget) focusLastChip(event, '');
      },
      onBlur: (event: FocusEvent<HTMLElement>) => {
        focus.forgetFocus(event.target, event.relatedTarget);
        if (event.currentTarget.contains(event.relatedTarget)) return;
        setFocused(false);
        setTouchedState(true);
      },
      children: (
        <ChipListContext value={link}>
          {written
            ? children
            : list.map((entry, index) => {
                const chip = parts.chip(entry);
                // The chips are tracked by position, so a value with equal texts renders without a warning.
                return (
                  <Chip key={index} removable={chip.removable} disabled={chip.disabled} selected={chip.selected}>
                    {chip.value}
                  </Chip>
                );
              })}
          {hasTextBox && (
            <ChipListTextBox
              hosted={suggestions.hosted ? hostedInput : null}
              field={field}
              props={{
                ...themeAttrs.input,
                ...toReactProps(parts.input),
                'aria-label': ariaLabel,
                'aria-labelledby': ariaLabelledBy,
                value: draft,
                onChange: onInput,
                onKeyDown,
                onPaste,
                onBlur: onInputBlur,
              }}
              inputRef={inputRef}
            />
          )}
          <FormHiddenInputs input={parts.formInput} multiple form={form} onInvalid={onInvalid} />
        </ChipListContext>
      ),
    },
    withoutReserved(rest, RESERVED),
  ) as unknown as ChipListRenderProps;
  return renderContainerRoot<ChipListRenderProps, undefined>(render, root, undefined);
}

/** The {@link ChipList} component and its `displayName`. */
interface ChipListComponent {
  <T extends ChipListEntry = string>(props: ChipListProps<T>): ReactElement;
  displayName: string;
}

/**
 * A text box for several values. Each text that the user types and confirms with Enter becomes a removable chip in
 * front of the text box. It renders a `<div>` that holds one `Chip` per value, a native `<input type="text">`, and
 * hidden inputs for forms.
 *
 * The list has no role. A screen reader reads each chip text, then its remove button, then the text box. Enter adds
 * the text after trimming it, unless the list has it already. Enter with no text submits the form as usual. Tab
 * reaches each remove button, then the text box. After a click on a remove button, focus moves to the text box.
 *
 * An entry is a string, or a `ChipListItem` with `removable: false` (no remove button), `disabled` and `selected`.
 * An item with `selected` set is a selectable chip: a press toggles it and reports the change with the reason
 * `toggle`. Backspace in the empty text box moves focus to the last chip. Backspace or Delete on a focused chip
 * removes it and moves focus to the previous chip (Delete: the next), else to the text box.
 *
 * The list draws one chip per value itself. To write the chips yourself, give it one `Chip` per value as `children`, in
 * the order of the value, and bind the value. `delimiter` makes a typed separator add a chip, `addOnPaste` splits pasted
 * text into chips, and `max` limits the values the user can add. A full list has no text
 * box until a chip is removed.
 *
 * Control the values with `value` and `onValueChange`, or set `defaultValue` and let the list keep them. A change of
 * the user shows at once.
 *
 * It takes part in native forms. With `name`, `FormData` has one entry per chip, and `form` ties them to another
 * form. With `required`, the form does not submit while the list is empty. A form reset restores the start values.
 *
 * To suggest values while the user types, stand the list inside an `Autocomplete.Root`, outside the `FormField`. Put an
 * `Autocomplete.Content` with the options beside the list. The text box of the list becomes the input of the
 * Autocomplete. The list keeps the value, the text, the field and the form, so bind them on the list, not on the Root.
 * The Root then always behaves as `multiple`, stays open after a choice, and keeps the typed text when it closes. Enter
 * chooses the highlighted option, else adds the text. A choice of an option that is a chip already removes it.
 *
 * Inside a `FormField`, the text box is the control of the field. The `Label` names it, and the hints and errors
 * of the field describe it. Outside a `FormField`, give it `aria-label` or `aria-labelledby`.
 *
 * The facts of the list are `data-*` attributes on the root. The text box gets `aria-invalid="true"` only while the
 * list is not valid and the user has left it or tried to submit.
 *
 * @example
 * <ChipList aria-label="Toppings" name="toppings" defaultValue={['Pizza']} placeholder="Add a topping" />
 * @typeParam T - The type of the entries you give: `string` (the default) or `ChipListItem`. The value also holds the texts
 * the user types, so its type is `ChipListValue<T>`.
 * @cckPart root
 * @cckPart input
 * @param props - The ChipList props.
 * @returns The rendered list.
 */
export const ChipList: ChipListComponent = Object.assign(ChipListImpl, { displayName: 'ChipList' });
