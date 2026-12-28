<script setup lang="ts" generic="T extends ChipListEntry = string">
import {
  computed,
  mergeProps,
  nextTick,
  onMounted,
  onUpdated,
  provide,
  ref,
  shallowRef,
  useAttrs,
  useSlots,
  useTemplateRef,
  watch,
  type ComponentPublicInstance,
  type VNode,
} from 'vue';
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
} from '@cocokits/machines/chip-list';
import { moveFocusInFrame } from '@cocokits/cdk/focus';
import { formFieldStateAttrs } from '@cocokits/machines/form-field';
import { Primitive, useFormParticipation, useThemeAttrs } from '@cocokits/vue-core';
import { CHIP_LIST_LINK_KEY, type ChipListLink } from '../internal/chip-in-list';
import { useFormFieldContext } from '../internal/form-field-context';
import { formHiddenEntries, formHiddenInputs } from '../internal/form-hidden-inputs';
import { isEmptyContent, Nodes } from '../internal/own-content';
import { omit } from '../internal/record';
import { rootElementOf } from '../internal/root-element';
import { useFieldControl } from '../internal/use-field-control';
import { useUnnamedWarning } from '../internal/use-unnamed-warning';
import { createChipCountWarning, drawChips } from './chip-list-drawn';
import { addChipListPieces, getPastedPieces, isTypedDelimiter } from './chip-list-add';
import {
  focusChipAt,
  getChipPosition,
  getFocusedRemovePosition,
  getListChips,
  getRenderedEntries,
  hasRemoveButton,
} from './chip-list-dom';
import { useChipListSuggestions } from './chip-list-suggestions';
import { useChipListConfig } from './chip-list.config';
import type { ChipListEmits, ChipListProps } from './chip-list.types';
import { useChipListModel } from './use-chip-list-model';

defineOptions({ name: 'CckChipList', inheritAttrs: false });

// A Boolean prop that is absent would be `false`; `undefined` lets the field's and the fieldset's facts decide.
const props = withDefaults(defineProps<ChipListProps<T>>(), {
  id: undefined,
  ariaDescribedby: undefined,
  ariaLabel: undefined,
  ariaLabelledby: undefined,
  placeholder: '',
  name: undefined,
  form: undefined,
  addOnBlur: undefined,
  addOnPaste: undefined,
  delimiter: undefined,
  max: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  invalid: undefined,
  pending: undefined,
  hidden: undefined,
  touched: undefined,
  dirty: undefined,
  submitted: undefined,
  modelValue: undefined,
  defaultValue: undefined,
  as: 'div',
  asChild: false,
});
const emit = defineEmits<ChipListEmits<T>>();

defineSlots<{
  /**
   * The chips, one `Chip` per value in the order of `v-model`. With `asChild`, the one child the root merges onto,
   * whose children are the chips. When not set, the list draws one chip for each value itself.
   *
   * @remarks The list puts its text box after the chips. It finds the value of a chip by the position of the chip, so
   * bind `v-model` and write one chip per value. The content of a list is chips only.
   *
   * @cckSemantic chip-list.default
   * @cckParity Only this framework merges the root onto a child with `asChild`.
   *
   * @example
   * <ChipList v-model="toppings" aria-label="Toppings">
   *   <Chip v-for="topping in toppings" :key="topping" removable>{{ topping }}</Chip>
   * </ChipList>
   */
  default?(): unknown;
}>();

const startValue: readonly ChipListEntry[] = props.defaultValue ?? [];
const model = useChipListModel(props, startValue);
const mountValue: readonly ChipListEntry[] = [...(model.value ?? [])];
const current = computed<readonly ChipListEntry[]>(() => model.value ?? []);

const config = useChipListConfig(() => ({
  addOnBlur: props.addOnBlur,
  addOnPaste: props.addOnPaste,
  delimiter: props.delimiter,
  max: props.max,
}));
const slots: { default?: () => VNode[] } = useSlots();
const attrs = useAttrs();
const field = useFormFieldContext();
const themeAttrs = useThemeAttrs(chipListAnatomy);
const root = useTemplateRef<ComponentPublicInstance>('root');
const input = shallowRef<HTMLInputElement | null>(null);

const draft = ref('');
const focused = ref(false);
const touchedState = ref(false);
const dirtyState = ref(false);
// The hidden inputs' `invalid` event (a blocked submit): the list counts as invalid and submitted until the value
// changes, so the text box shows `aria-invalid` and the field shows its error.
const rejected = ref(false);
// A new key makes the hidden inputs again, so the browser's reset (which clears them) cannot leave one empty.
const inputsKey = ref(0);

/** Writes the model, which emits `update:modelValue`. */
function write(next: readonly ChipListEntry[]): void {
  dirtyState.value = true;
  model.value = [...next];
}

const primary = useFieldControl(
  field,
  input,
  () => parts.value.control,
  'gets no generated id and no description from the field, and its state does not reach the field',
);
const participation = useFormParticipation({
  elementRef: input,
  getValue: () => draft.value,
  onReset: () => {
    touchedState.value = false;
    dirtyState.value = false;
    rejected.value = false;
    draft.value = '';
    inputsKey.value += 1;
    if (!isSameChipListValue(current.value, mountValue)) model.value = [...mountValue];
  },
});

const parts = computed(() =>
  getChipListProps(
    {
      value: current.value,
      draft: draft.value,
      placeholder: props.placeholder,
      id: props.id,
      ariaDescribedBy: props.ariaDescribedby,
      name: props.name,
      disabled: props.disabled === true || participation.fieldsetDisabled.value,
      readOnly: props.readonly,
      required: props.required,
      form: props.form,
      invalid: rejected.value ? true : props.invalid,
      pending: props.pending,
      touched: props.touched ?? touchedState.value,
      dirty: props.dirty ?? dirtyState.value,
      submitted: (props.submitted ?? participation.submitted.value) || rejected.value,
      focused: focused.value,
      hidden: props.hidden,
    },
    field ? { ids: primary.value ? field.ids.value : undefined, state: field.own.value } : undefined,
  ),
);

useUnnamedWarning('Chip list', input, {
  level: 'error',
  fix: 'Add a Label with text to its FormField, or an aria-label, or an aria-labelledby that points to an element with text.',
});

/** Moves the focus to the text box. */
function focusInput(): void {
  moveFocusInFrame(input.value);
}

/** The root element of the list, once mounted. */
const listElement = (): HTMLElement | null => rootElementOf(root.value) as HTMLElement | null;

/** The chips as rendered, written or drawn: the keys read what the user sees. */
const readEntries = (): readonly ChipListEntry[] => getRenderedEntries(listElement());

// The values changed (the parent set them, or the user did): a focused remove button whose chip is gone, would
// lose the focus with it, so the focus moves to the text box first. A button whose position stays keeps it.
watch(
  current,
  (next) => {
    rejected.value = false;
    const position = getFocusedRemovePosition(listElement());
    if (position >= next.length && !parts.value.control.disabled) focusInput();
  },
  { flush: 'pre' },
);
// A list that turns read-only takes the buttons out of the tab order: the focus moves to the text box.
watch(
  () => parts.value.control.readOnly === true,
  (readOnly) => {
    if (readOnly && !parts.value.control.disabled && getFocusedRemovePosition(listElement()) >= 0) focusInput();
  },
  { flush: 'pre' },
);

/** Syncs the form value once the draft is in the box. */
function syncParticipation(): void {
  void nextTick(() => {
    participation.syncValue();
  });
}

// An AutocompleteRoot around the list turns the text box into its input and asks the list for value, text and facts.
const suggestions = useChipListSuggestions({
  list: () => current.value,
  draft,
  facts: () => parts.value.input,
  root: listElement,
  field,
  max: () => config.value.max,
  write,
  sync: syncParticipation,
  element: input,
});

/** Adds the draft text as a chip (a duplicate or an empty text adds nothing) and clears the draft. A full list keeps it. */
function commit(): void {
  if (isChipListFull(current.value, config.value.max)) return;
  const next = addChipListValue(current.value, draft.value, config.value.max);
  if (next !== current.value) write(next);
  draft.value = '';
  syncParticipation();
}

function onKeydown(event: KeyboardEvent): void {
  const target = getChipListBackspaceTarget(event, draft.value, readEntries());
  if (target !== null) {
    event.preventDefault();
    focusChipAt(listElement(), target);
    return;
  }
  if (!isChipListAddKey(event) || parts.value.chipDisabled || draft.value.trim() === '') return;
  if (suggestions.takesEnter(event)) return;
  event.preventDefault();
  commit();
}

// Not `chipDisabled`: a list that lost the focus because it was disabled still adds its text, as after Tab.
function onBlur(): void {
  if (config.value.addOnBlur && parts.value.control.readOnly !== true && draft.value.trim() !== '') commit();
}

/** Typing the delimiter adds every piece before the last one, in order; the last piece stays in the text box. */
function onInput(event: Event): void {
  const target = event.target as HTMLInputElement;
  const { delimiter, max } = config.value;
  if (parts.value.chipDisabled || isChipListFull(current.value, max) || !isTypedDelimiter(event, delimiter)) {
    draft.value = target.value;
    return;
  }
  const pieces = splitChipListText(target.value, delimiter);
  const rest = pieces[pieces.length - 1] ?? '';
  // The draft may not change (a duplicate), so the box is set here, not only through the render.
  target.value = rest;
  draft.value = rest;
  const next = addChipListPieces(current.value, pieces.slice(0, -1), max);
  if (next !== current.value) write(next);
  syncParticipation();
}

/** A paste into a list that can add is split into chips, as one change; the text in the box stays. */
function onPaste(event: ClipboardEvent): void {
  const { addOnPaste, delimiter, max } = config.value;
  if (!addOnPaste || parts.value.chipDisabled || isChipListFull(current.value, max)) return;
  event.preventDefault();
  const pieces = getPastedPieces(event.clipboardData?.getData('text/plain') ?? '', delimiter);
  const next = addChipListPieces(current.value, pieces, max);
  if (next !== current.value) write(next);
}

/** The chip at `index` asked to be removed: only that position goes, and the focus moves to the text box. */
function removeAt(index: number): void {
  const next = removeChipListValue(current.value, index);
  if (next !== current.value) write(next);
  focusInput();
}

/** The press of a selectable chip flips the `selected` of its item. */
function toggleAt(index: number): void {
  const next = toggleChipListItem(current.value, index);
  if (next !== current.value) write(next);
}

/** What the chips, written or drawn, report to: found by position. */
const link: ChipListLink = {
  disabled: () => parts.value.chipDisabled,
  remove: (chip) => {
    removeAt(getChipPosition(chip));
  },
  toggle: (chip) => {
    toggleAt(getChipPosition(chip));
  },
};
// The chips of the list never move the focus themselves after they leave: the list does.
provide(CHIP_LIST_LINK_KEY, link);

/**
 * Backspace or Delete on a focused chip removes it, only while it shows its remove button; focus goes to the neighbour
 * chip, else the text box. The keys read the chips as rendered, in both modes.
 */
function onChipKeydown(event: KeyboardEvent): void {
  if (!(event.target instanceof HTMLButtonElement)) return;
  const key = getChipListRemoveKey(event);
  const chips = getListChips(listElement());
  const index = chips.findIndex((chip) => chip.contains(event.target as Node));
  if (key === null || index < 0 || !hasRemoveButton(chips[index])) return;
  const next = removeChipListValue(current.value, index);
  if (next === current.value) return;
  event.preventDefault();
  const after = getChipListFocusAfterRemove(readEntries(), index, key);
  write(next);
  void nextTick(() => {
    if (after === 'input') focusInput();
    else focusChipAt(listElement(), after);
  });
}

function onFocusin(): void {
  focused.value = true;
}

function onFocusout(event: FocusEvent): void {
  const container = rootElementOf(root.value);
  if (event.relatedTarget instanceof Node && container?.contains(event.relatedTarget)) return;
  focused.value = false;
  touchedState.value = true;
  emit('blur', event);
}

/**
 * A blocked submit: the list shows the invalid and submitted facts and the text box takes the focus; the event is not
 * canceled.
 */
function onInvalid(): void {
  rejected.value = true;
  // The browser focuses the invalid input right after the event, so the text box takes the focus back after it.
  focusInput();
  setTimeout(focusInput, 0);
}

/** The hidden inputs render for a name or for required; one empty input blocks the submit of an empty required list. */
const formEntries = computed(() => formHiddenEntries(parts.value.formInput, true));

/** The attrs are not reactive, so the template reads them through a function. The machine's facts win. */
const rootBound = (): Record<string, unknown> =>
  mergeProps(
    omit(attrs, 'class', ...formFieldStateAttrs),
    themeAttrs.value.root,
    omit(parts.value.root, 'class'),
    { onFocusin, onFocusout, onKeydown: onChipKeydown },
    { class: [parts.value.root.class, attrs.class] },
  );

// Whether the last render held written chips: the warning below reads it after the render.
let written = false;

/**
 * The chips (the author's, or one per value when none is written), then the text box and the hidden form inputs.
 * `content` is the default slot, or the children of the `asChild` child.
 */
function tree(content?: VNode[]): VNode[] {
  const { input: inputParts, formInput } = parts.value;
  written = !isEmptyContent(content);
  return [
    ...(written ? (content ?? []) : drawChips(current.value, parts.value.chip)),
    suggestions.textBox({
      ...themeAttrs.value.input,
      ...omit(inputParts, 'class'),
      'aria-label': props.ariaLabel,
      'aria-labelledby': props.ariaLabelledby,
      class: inputParts.class,
      value: draft.value,
      onInput,
      onKeydown,
      onPaste,
      onBlur,
    }),
    ...formHiddenInputs({
      entries: formEntries.value,
      formInput,
      form: props.form,
      autocomplete: 'off',
      generation: inputsKey.value,
      onInvalid,
    }),
  ];
}

// Development only, after the render has settled: written chips must match the values in number.
const warnOnMismatch = createChipCountWarning(listElement, () => current.value.length);
onMounted(() => {
  warnOnMismatch(written);
});
onUpdated(() => {
  warnOnMismatch(written);
});

defineExpose({
  /**
   * Moves the focus to the text box. Does nothing before mount.
   *
   * @example
   * <ChipList ref="list" v-model="toppings" aria-label="Toppings" />
   * <!-- In the script: const list = useTemplateRef('list'); then list.value?.focus(). -->
   *
   * @cckSemantic chip-list.focus
   */
  focus(options?: FocusOptions): void {
    input.value?.focus(options);
  },
  /**
   * Clears the touched, dirty and submitted state that the list keeps itself. The chips do not change.
   *
   * @example
   * <ChipList ref="list" v-model="toppings" aria-label="Toppings" />
   * <!-- In the script: const list = useTemplateRef('list'); then list.value?.reset(). -->
   *
   * @cckSemantic chip-list.reset
   */
  reset(): void {
    touchedState.value = false;
    dirtyState.value = false;
    rejected.value = false;
    participation.clearSubmitted();
  },
  /**
   * The DOM element of the root: the `<div>`, or the element of the `as` component or the `asChild` child. It is
   * `null` before mount.
   *
   * @example
   * <ChipList ref="list" v-model="toppings" aria-label="Toppings" />
   * <!-- In the script: const list = useTemplateRef('list'); then list.value?.element is the root. -->
   *
   * @cckSemantic none
   * @cckParity Templates reach the DOM node through the component ref.
   */
  get element(): Element | null {
    return rootElementOf(root.value);
  },
  /**
   * The native text box. It is `null` before mount.
   *
   * @example
   * <ChipList ref="list" v-model="toppings" aria-label="Toppings" />
   * <!-- In the script: const list = useTemplateRef('list'); then list.value?.inputElement?.focus(). -->
   *
   * @cckSemantic none
   * @cckParity Templates reach the DOM node through the component ref.
   */
  get inputElement(): HTMLInputElement | null {
    return input.value;
  },
});
</script>

<template>
  <Primitive
    ref="root"
    v-bind="rootBound()"
    :as="as"
    :as-child="asChild || as === 'template'"
    :priority-attrs="Object.keys(omit(parts.root, 'class'))"
    :as-child-content="tree"
  >
    <slot v-if="asChild || as === 'template'" />
    <Nodes v-else :nodes="tree(slots.default?.())" />
  </Primitive>
</template>
