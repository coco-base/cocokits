<script setup lang="ts" generic="T = string, M extends boolean = false, R extends boolean = boolean">
import {
  computed,
  h,
  onBeforeUnmount,
  provide,
  ref,
  shallowRef,
  useId,
  watch,
  type FunctionalComponent,
  type VNode,
} from 'vue';
import {
  autocompleteValueText,
  createAutocompleteState,
  getAutocompleteProps,
  transitionAutocomplete,
  type AutocompleteEvent,
  type AutocompleteLabels,
  type AutocompleteState,
  type AutocompleteTransition,
} from '@cocokits/machines/autocomplete';
import { visuallyHiddenStyle } from '@cocokits/utils';
import { useFormParticipation } from '@cocokits/vue-core';
import {
  AUTOCOMPLETE_HOST_KEY,
  hostedChoice,
  type AutocompleteHost,
  type AutocompleteHostSlot,
} from '../internal/autocomplete-host';
import { createCloseHold } from '../internal/close-hold';
import { useFormFieldContext, type FormFieldContextValue } from '../internal/form-field-context';
import { formHiddenEntries, formHiddenInputs } from '../internal/form-hidden-inputs';
import { isFieldsetDisabled } from '../internal/is-fieldset-disabled';
import { liveElementRef } from '../internal/live-element';
import { useFieldControl } from '../internal/use-field-control';
import { useFocusedFact } from '../internal/use-focused-fact';
import { useLockableOpen } from '../internal/use-lockable-open';
import { useUnnamedWarning } from '../internal/use-unnamed-warning';
import { useAutocompleteConfig } from './autocomplete.config';
import {
  provideAutocomplete,
  type AutocompleteInputAria,
  type AutocompleteInputBinding,
  type AutocompleteItemRegistration,
} from './autocomplete.context';
import type { AutocompleteOptionConfig, AutocompleteRootEmits, AutocompleteRootProps } from './autocomplete.types';
import { hostedQuery, hostedState, useHostedBindingWarning } from './use-autocomplete-host';
import { useAutocompleteHighlight } from './use-autocomplete-highlight';
import { useAutocompleteModel } from './use-autocomplete-model';
import { useAutocompleteRegistry } from './use-autocomplete-registry';

defineOptions({ name: 'CckAutocompleteRoot', inheritAttrs: false });

// A Boolean prop that is absent would be `false`; `undefined` lets the config, the field and the fieldset decide.
const props = withDefaults(defineProps<AutocompleteRootProps<T, M, R>>(), {
  modelValue: undefined,
  defaultValue: undefined,
  open: undefined,
  defaultOpen: false,
  multiple: undefined,
  requireSelection: undefined,
  autoHighlight: undefined,
  ignoreFilter: false,
  by: undefined,
  itemToStringValue: undefined,
  optionConfig: undefined,
  labels: undefined,
  disabled: undefined,
  readonly: undefined,
  required: undefined,
  invalid: undefined,
  touched: undefined,
  dirty: undefined,
  submitted: undefined,
  name: undefined,
  form: undefined,
});
defineEmits<AutocompleteRootEmits<T, M, R>>();
defineSlots<{
  /**
   * The input and the list. The slot gives you the value and the open state. When not set, nothing shows.
   *
   * The slot is always rendered. Use the fields only when you need the value or the open state in the template.
   *
   * @example
   * <AutocompleteRoot v-model="fruit" #default="{ open }">
   *   <AutocompleteInput aria-label="Fruit" />
   *   <AutocompleteContent>...</AutocompleteContent>
   *   <p>The list is {{ open ? 'open' : 'closed' }}.</p>
   * </AutocompleteRoot>
   */
  default?(props: {
    /**
     * The chosen value. A single Autocomplete gives one value or `null`. One with `multiple` gives a list of values.
     * @cckSemantic none
     * @cckParity Slot prop: the model of the root.
     */
    modelValue: unknown;
    /**
     * Whether the list is open.
     * @cckSemantic none
     * @cckParity Slot prop: the open state of the root.
     */
    open: boolean;
  }): unknown;
}>();

const id = useId();
// The Autocomplete's field is the FormField nearest to its input: the one the input reports, else the one around the
// Root.
const enclosing = useFormFieldContext();
const reported = shallowRef<FormFieldContextValue | undefined>(undefined);
const field = computed(() => reported.value ?? enclosing);
const config = useAutocompleteConfig(() => ({
  requireSelection: props.requireSelection,
  autoHighlight: props.autoHighlight,
  labels: props.labels,
  optionConfig: props.optionConfig as AutocompleteOptionConfig | undefined,
}));
const { model, mountValue, restore, multiple, current, single, stateValue, write, same } = useAutocompleteModel<
  T,
  M,
  R
>(props);

// The Chip list that hosts the input, if there is one: it gives the Root its entries, text, field facts and anchor.
const hostSource = shallowRef<(() => AutocompleteHost) | null>(null);
const host = computed(() => hostSource.value?.() ?? null);

const input = liveElementRef();
const inputElement = input.element;
const clearElement = shallowRef<HTMLElement | null>(null);
const contentElement = shallowRef<HTMLElement | null>(null);
const mounted = shallowRef(false);
const layerActive = shallowRef(false);
const inputAria = shallowRef<AutocompleteInputAria>({
  label: undefined,
  labelledby: undefined,
  describedby: undefined,
});
const binding = shallowRef<AutocompleteInputBinding | null>(null);
const touched = ref(false);
const dirty = ref(false);
const empties = ref(0);
// The text typed since the list opened; it drives the filter.
const query = ref('');
// The typed texts among the values: the functions of the author never get them.
const typed = shallowRef<readonly string[]>([]);
// The browser's message after a blocked submit; the input takes the focus then, which hides its bubble.
const blockedMessage = ref<string | null>(null);
// A new key makes the hidden inputs again, so the browser's reset (which clears them) cannot leave one empty.
const inputsKey = ref(0);
// An outside press is being decided: the focus move it causes must not close the list on its own.
let focusOutHeld = false;
// The value the user just set, so that the text does not follow it a second time.
let userValue: { readonly value: unknown } | null = null;

/** The text of a value: the label function of the input, else `String`; never the content of an option. */
function labelOf(value: unknown): string {
  const itemToStringLabel = binding.value?.displayValue() as ((value: unknown) => string) | undefined;
  const { requireSelection } = config.value;
  return autocompleteValueText<unknown>({ itemToStringLabel, requireSelection, typed: typed.value }, value);
}

// The text the user typed or chose; until then the text of the value, which follows it when it changes from outside.
const localText = shallowRef<string | null>(null);
const text = computed(
  () => host.value?.text ?? binding.value?.boundText() ?? localText.value ?? (multiple.value ? '' : labelOf(single())),
);
const mountText = multiple.value ? '' : labelOf(mountValue);

/** Changes the text and tells the input; `previous` is the text before the event that changes it. */
function setText(next: string, previous = text.value): void {
  // A hosted text is the list's: the list sets it from its own handlers.
  if (host.value) return;
  localText.value = next;
  if (next === previous) return;
  binding.value?.emitText(next);
}

const primary = useFieldControl(
  field,
  inputElement,
  () => parts.value.control,
  'gets no generated id and no description from the field, and its state does not reach the field',
);
const participation = useFormParticipation({
  elementRef: computed(() => inputElement.value as HTMLInputElement | null),
  getValue: () => text.value,
  onReset: () => {
    touched.value = false;
    dirty.value = false;
    typed.value = [];
    blockedMessage.value = null;
    inputsKey.value += 1;
    // The list restores its own value and text; the suggestions close.
    if (host.value) {
      setOpen(false);
      return;
    }
    userValue = { value: mountValue };
    restore();
    setText(mountText);
  },
});

const isOwnDisabled = (): boolean => props.disabled === true || participation.fieldsetDisabled.value;
const isDisabled = computed(() => isOwnDisabled() || host.value?.input.disabled === true);
// A Chip list that hosts the input watches the focus itself.
const focused = useFocusedFact(inputElement, isOwnDisabled, field);
const isReadOnly = computed(() => props.readonly === true || host.value?.input.readonly === true);
const fieldLocked = computed(
  () => field.value?.own.value.disabled === true || field.value?.own.value.readOnly === true,
);
const interactive = computed(() => !isDisabled.value && !isReadOnly.value && !fieldLocked.value);
// The lock of the open state is read at once, also in the setup of a part. The facts of the host read the hint slot
// of its FormField, which must run in a render only, so the lock follows the host after the render.
const isHostLocked = (): boolean => host.value?.input.disabled === true || host.value?.input.readonly === true;
const hostLocked = shallowRef(false);
watch(
  isHostLocked,
  (locked) => {
    hostLocked.value = locked;
  },
  { flush: 'post' },
);
const { open: openState, setOpen } = useLockableOpen(
  props,
  () => props.disabled === true || props.readonly === true || fieldLocked.value,
  {
    late: {
      known: () => participation.fieldsetDisabled.value || hostLocked.value,
      now: () => isFieldsetDisabled(inputElement.value) || isHostLocked(),
    },
  },
);
const isOpen = computed(() => openState.value && interactive.value);
const { registry, items, registerItem } = useAutocompleteRegistry<T>(isOpen);

const baseState = computed<AutocompleteState<T>>(() =>
  createAutocompleteState<T>({
    id,
    open: isOpen.value,
    mounted: mounted.value,
    items: items.value,
    value: stateValue(),
    multiple: multiple.value,
    requireSelection: config.value.requireSelection,
    typed: typed.value,
    autoHighlight: config.value.autoHighlight,
    isItemEqual: same,
    itemToStringLabel: binding.value?.displayValue() as ((value: T) => string) | undefined,
    itemToStringValue: props.itemToStringValue as ((value: T) => string) | undefined,
    hasEmpty: empties.value > 0,
    labelledBy: inputAria.value.labelledby,
    ariaLabel: inputAria.value.label,
    ariaDescribedBy: inputAria.value.describedby,
    labels: config.value.labels as AutocompleteLabels,
    blockedSubmit: blockedMessage.value !== null,
    name: props.name,
    disabled: isDisabled.value,
    readOnly: isReadOnly.value,
    required: props.required,
    invalid: props.invalid,
    touched: props.touched ?? touched.value,
    dirty: props.dirty ?? dirty.value,
    submitted: props.submitted ?? participation.submitted.value,
    focused: focused.value,
    filter: !props.ignoreFilter,
    inputValue: text.value,
    query: hostedQuery(isOpen.value, query.value, host.value),
    ...hostedState<T>(host.value),
  }),
);
const { highlighted, reveal, begin } = useAutocompleteHighlight<T>({ isOpen, registry, state: () => baseState.value });
const state = computed<AutocompleteState<T>>(() => ({
  ...baseState.value,
  highlighted: isOpen.value ? highlighted.value : undefined,
}));
const fieldFacts = computed(() =>
  field.value ? { ids: primary.value ? field.value.ids.value : undefined, state: field.value.own.value } : undefined,
);

/** The option an event chooses: the clicked one, else the highlighted one. */
function chosenOption(event: AutocompleteEvent): AutocompleteItemRegistration<T> | undefined {
  const key = event.type === 'OPTION.CLICK' ? event.key : state.value.highlighted;
  return registry.value.find((option) => option.key === key);
}

/** A choice of a hosted Root goes to the host, which changes both value and text; `true` when the host took it. */
function hostedChoose(value: unknown): boolean {
  if (!host.value) return false;
  const choice = hostedChoice(host.value.texts, value as readonly string[]);
  if (choice !== undefined) host.value.choose(choice);
  return true;
}

/** The value and the text a transition changes; each reports its change once, and only when it differs. */
function applyChange(next: AutocompleteTransition<T>, previousText: string): void {
  if (next.typed) typed.value = next.typed;
  if (next.value !== undefined && next.valueReason !== undefined) {
    if (!hostedChoose(next.value)) {
      userValue = { value: next.value };
      dirty.value = true;
      blockedMessage.value = null;
      write(next.value);
    }
  }
  if (next.inputValue !== undefined) setText(next.inputValue, previousText);
}

/** The open state, the highlight, the query and the focus a transition changes. */
function applyView(next: AutocompleteTransition<T>, event: AutocompleteEvent): void {
  if (next.open) {
    if (next.open.open && !isOpen.value) begin(event);
    setOpen(next.open.open);
  }
  if (next.highlight !== undefined) highlighted.value = next.highlight ?? undefined;
  if (next.reveal) reveal();
  if (next.query !== undefined) query.value = next.query;
  if (next.focus === 'input') inputElement.value?.focus();
}

const hold = createCloseHold();

function send(event: AutocompleteEvent): void {
  if (hold.skips(event)) return;
  const next = transitionAutocomplete(state.value, event);
  if (!next) return;
  const previousText = text.value;
  if (event.type === 'OPTION.CLICK' || event.type === 'LIST.CHOOSE') chosenOption(event)?.chosen(event.event);
  hold.run(next.open?.open === false, () => {
    applyChange(next, previousText);
    applyView(next, event);
  });
}

const parts = computed(() => getAutocompleteProps<T>(state.value, send, fieldFacts.value));

// The query goes once the list is gone: before that the options must not change.
watch([isOpen, mounted], ([open, shown]) => {
  if (!open && !shown) query.value = '';
});

// A value that changes from outside (a bound `v-model`) moves the text to its label; nobody is told. A value the user
// set has moved the text already.
watch(
  () => model.value,
  (next) => {
    const user = userValue;
    userValue = null;
    if (user && Object.is(user.value, next)) return;
    if (!multiple.value) localText.value = labelOf(next);
  },
  { flush: 'sync' },
);

watch(
  () => [model.value, text.value],
  () => {
    blockedMessage.value = null;
  },
);

useHostedBindingWarning(
  () => host.value !== null && (props.modelValue !== undefined || binding.value?.boundText() !== undefined),
);

// A hosted input has the name of the list, which warns for itself.
const nameTarget = {
  get value(): HTMLElement | null {
    return host.value ? null : inputElement.value;
  },
};
useUnnamedWarning(() => (field.value ? 'Autocomplete in a FormField' : 'Autocomplete'), nameTarget, {
  fix: 'Add a Label with text to its FormField, or an aria-label, or an aria-labelledby that points to an element with text, to the AutocompleteInput.',
});
onBeforeUnmount(() => {
  userValue = null;
});

function onInvalid(event: Event): void {
  blockedMessage.value = (event.target as HTMLInputElement).validationMessage;
  // The browser focuses the invalid input right after the event, so the input takes the focus back after it.
  inputElement.value?.focus();
  setTimeout(() => {
    inputElement.value?.focus();
  }, 0);
}

const hostSlot: AutocompleteHostSlot = {
  set: (source) => {
    hostSource.value = source;
  },
  hasHighlight: () => isOpen.value && state.value.highlighted !== undefined,
};
provide(AUTOCOMPLETE_HOST_KEY, hostSlot);

provideAutocomplete({
  parts,
  state,
  field: fieldFacts,
  open: isOpen,
  mounted,
  inputElement,
  followInput: input.follow,
  anchorElement: computed(
    () => host.value?.anchor ?? (primary.value ? field.value?.inputWrapper.value : null) ?? inputElement.value,
  ),
  hostedInput: computed(() => host.value?.input ?? null),
  clearElement,
  contentElement,
  layerActive,
  send,
  setInputAria: (aria: AutocompleteInputAria) => {
    const was = inputAria.value;
    if (was.label !== aria.label || was.labelledby !== aria.labelledby || was.describedby !== aria.describedby) {
      inputAria.value = aria;
    }
  },
  reportInputField: (next: FormFieldContextValue | undefined) => {
    reported.value = next;
  },
  bindInput: (next: AutocompleteInputBinding) => {
    binding.value = next;
  },
  setFocused: (value: boolean) => {
    focused.value = value;
  },
  closeByLock: () => {
    setOpen(false);
  },
  setTouched: () => {
    touched.value = true;
  },
  isFocusOutHeld: () => focusOutHeld,
  holdFocusOut: (hold: boolean) => {
    focusOutHeld = hold;
  },
  registerEmpty: () => {
    empties.value += 1;
    return () => {
      empties.value -= 1;
    };
  },
  optionDisabled: (value: T) =>
    (config.value.optionConfig as AutocompleteOptionConfig<T> | undefined)?.({ value, label: labelOf(value) }).disabled,
  registerItem,
  groupItemKeys: (groupKey: string) =>
    registry.value.filter((option) => option.groupKey === groupKey).map((option) => option.key),
});

/** What the default slot receives. */
const slotProps = computed(() => ({ modelValue: current.value, open: isOpen.value }));

/** What follows the parts: the hidden form inputs and the message of a blocked submit. */
const After: FunctionalComponent = (): VNode[] => {
  const { formInput, validationMessage } = parts.value;
  return [
    ...formHiddenInputs({
      entries: formHiddenEntries(formInput, multiple.value),
      formInput,
      form: props.form,
      autocomplete: 'off',
      generation: inputsKey.value,
      onInvalid,
    }),
    ...(blockedMessage.value === null
      ? []
      : [h('span', { ...validationMessage, style: visuallyHiddenStyle }, blockedMessage.value)]),
  ];
};

defineExpose({
  /**
   * The input element. `null` before mount.
   *
   * @example
   * <AutocompleteRoot ref="autocomplete"><AutocompleteInput aria-label="Fruit" /></AutocompleteRoot>
   * <!-- In the script: const autocomplete = useTemplateRef('autocomplete'); then autocomplete.value?.element is the input. -->
   *
   * @cckSemantic none
   * @cckParity Templates reach the DOM node through the component ref.
   */
  get element(): HTMLElement | null {
    return inputElement.value;
  },
});
</script>

<template>
  <slot v-bind="slotProps" />
  <After />
</template>
