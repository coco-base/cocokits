<script setup lang="ts" generic="T extends ChipListEntry = string">
import {
  computed,
  h,
  mergeProps,
  nextTick,
  provide,
  ref,
  shallowRef,
  useAttrs,
  useTemplateRef,
  watch,
  type ComponentPublicInstance,
  type VNode,
} from 'vue';
import { chipAnatomy } from '@cocokits/machines/chip';
import {
  addChipListValue,
  chipListAnatomy,
  getChipListBackspaceTarget,
  getChipListFocusAfterRemove,
  getChipListProps,
  getChipListRemoveKey,
  isChipListAddKey,
  removeChipListValue,
  toggleChipListItem,
  type ChipListEntry,
} from '@cocokits/machines/chip-list';
import { formFieldStateAttrs } from '@cocokits/machines/form-field';
import { Primitive, useFormParticipation, useThemeAttrs } from '@cocokits/vue-core';
import { Chip } from '../chip';
import { CHIP_IN_LIST_KEY } from '../internal/chip-in-list';
import { useFormFieldContext } from '../internal/form-field-context';
import { formHiddenEntries, formHiddenInputs } from '../internal/form-hidden-inputs';
import { Nodes } from '../internal/own-content';
import { omit } from '../internal/record';
import { rootElementOf } from '../internal/root-element';
import { useFieldControl } from '../internal/use-field-control';
import { useUnnamedWarning } from '../internal/use-unnamed-warning';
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
  addOnBlur: false,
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
   * The one child the root merges onto, used with `asChild` only. The list puts its chips and its text box inside it.
   * When not set, the list renders its own element.
   *
   * @remarks Without `asChild` the list has no content slot. It renders a chip for each value of `v-model`, and this
   * slot is ignored.
   *
   * @cckSemantic none
   * @cckParity Only this framework merges the root onto a child with `asChild`.
   *
   * @example
   * <ChipList as-child v-model="toppings" aria-label="Toppings"><section /></ChipList>
   */
  default?(): unknown;
}>();

const startValue: readonly ChipListEntry[] = props.defaultValue ?? [];
const model = useChipListModel(props, startValue);
const mountValue: readonly ChipListEntry[] = [...(model.value ?? [])];
const current = computed<readonly ChipListEntry[]>(() => model.value ?? []);

// The chips of the list never move the focus themselves after they leave: the list does.
provide(CHIP_IN_LIST_KEY, true);
const attrs = useAttrs();
const field = useFormFieldContext();
const themeAttrs = useThemeAttrs(chipListAnatomy);
const root = useTemplateRef<ComponentPublicInstance>('root');
const input = shallowRef<HTMLInputElement | null>(null);

const draft = ref('');
const focused = ref(false);
const touchedState = ref(false);
const dirtyState = ref(false);
// `reset()` clears the submitted fact until the form is submitted again.
const submittedCleared = ref(false);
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
    model.value = [...mountValue];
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
      invalid: rejected.value ? true : props.invalid,
      pending: props.pending,
      touched: props.touched ?? touchedState.value,
      dirty: props.dirty ?? dirtyState.value,
      submitted: (props.submitted ?? (participation.submitted.value && !submittedCleared.value)) || rejected.value,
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

watch(participation.submitted, (submitted) => {
  if (submitted) submittedCleared.value = false;
});

/** Moves the focus to the text box. */
function focusInput(): void {
  input.value?.focus();
}

/** The remove buttons of the chips, in order: the position of a button is the position of its value. */
function removeButtons(): HTMLElement[] {
  const container = rootElementOf(root.value);
  return container ? [...container.querySelectorAll<HTMLElement>(`.${chipAnatomy.classes.remove}`)] : [];
}

/** The chips, in order: the position of a chip is the position of its entry. */
function chipElements(): HTMLElement[] {
  const container = rootElementOf(root.value);
  return container ? [...container.querySelectorAll<HTMLElement>(`.${chipAnatomy.classes.root}`)] : [];
}

/** Moves focus to the first enabled button of the chip at `position`: its toggle, else its remove button. */
function focusChip(position: number): void {
  chipElements().at(position)?.querySelector<HTMLElement>('button:not(:disabled)')?.focus();
}

/** The position of the remove button that has the focus, or `-1`. */
function focusedButton(): number {
  const active = rootElementOf(root.value)?.ownerDocument.activeElement;
  return active ? removeButtons().indexOf(active as HTMLElement) : -1;
}

// The values changed (the parent set them, or the user did): a focused remove button whose chip is gone, would
// lose the focus with it, so the focus moves to the text box first. A button whose position stays keeps it.
watch(
  current,
  (next) => {
    rejected.value = false;
    const position = focusedButton();
    if (position >= next.length && !parts.value.control.disabled) focusInput();
  },
  { flush: 'pre' },
);
// A list that turns read-only takes the buttons out of the tab order: the focus moves to the text box.
watch(
  () => parts.value.control.readOnly === true,
  (readOnly) => {
    if (readOnly && !parts.value.control.disabled && focusedButton() >= 0) focusInput();
  },
  { flush: 'pre' },
);

/** Adds the draft text as a chip (a duplicate or an empty text adds nothing) and clears the draft. */
function commit(): void {
  const next = addChipListValue(current.value, draft.value);
  if (next !== current.value) write(next);
  draft.value = '';
  void nextTick(() => {
    participation.syncValue();
  });
}

function onKeydown(event: KeyboardEvent): void {
  const target = getChipListBackspaceTarget(event, draft.value, current.value);
  if (target !== null) {
    event.preventDefault();
    focusChip(target);
    return;
  }
  if (!isChipListAddKey(event) || parts.value.chipDisabled || draft.value.trim() === '') return;
  event.preventDefault();
  commit();
}

function onBlur(): void {
  if (props.addOnBlur && !parts.value.chipDisabled && draft.value.trim() !== '') commit();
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

/** Backspace or Delete on a focused chip removes it; focus goes to the neighbour chip, else the text box. */
function onChipKeydown(event: KeyboardEvent): void {
  if (event.target === input.value) return;
  const key = getChipListRemoveKey(event);
  const index = chipElements().findIndex((chip) => chip.contains(event.target as Node));
  if (key === null || index < 0) return;
  const next = removeChipListValue(current.value, index);
  if (next === current.value) return;
  event.preventDefault();
  const after = getChipListFocusAfterRemove(current.value, index, key);
  write(next);
  void nextTick(() => {
    if (after === 'input') focusInput();
    else focusChip(after);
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

/** The chips, one per value and tracked by position, then the text box and the hidden form inputs. */
function tree(): VNode[] {
  const { input: inputParts, formInput } = parts.value;
  return [
    ...current.value.map((entry, index) => {
      const chip = parts.value.chip(entry);
      return h(
        Chip,
        {
          key: index,
          removable: chip.removable,
          disabled: chip.disabled,
          // Bound with a listener: the list owns the state, so a press only asks it.
          selected: chip.selected,
          'onUpdate:selected': () => {
            toggleAt(index);
          },
          onRemove: () => {
            removeAt(index);
          },
        },
        () => chip.value,
      );
    }),
    h('input', {
      ...themeAttrs.value.input,
      ...omit(inputParts, 'class'),
      'aria-label': props.ariaLabel,
      'aria-labelledby': props.ariaLabelledby,
      class: inputParts.class,
      ref: input,
      value: draft.value,
      onInput: (event: Event) => {
        draft.value = (event.target as HTMLInputElement).value;
      },
      onKeydown,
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
    submittedCleared.value = true;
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
    <Nodes v-else :nodes="tree()" />
  </Primitive>
</template>
