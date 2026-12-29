<script setup lang="ts" generic="T = string">
import {
  computed,
  getCurrentInstance,
  inject,
  mergeProps,
  onBeforeUnmount,
  onBeforeUpdate,
  useAttrs,
  watch,
  type ComponentPublicInstance,
} from 'vue';
import { trackLabelActivation, type LabelActivation } from '@cocokits/cdk/form-control';
import { autocompleteAnatomy } from '@cocokits/machines/autocomplete';
import { isPropWritten, Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { toVueListeners } from '../internal/listeners';
import { useFormFieldContext } from '../internal/form-field-context';
import { omit } from '../internal/record';
import { FIELD_ZONE_KEY } from '../internal/use-field-control';
import { useAutocompleteContext } from './autocomplete.context';
import type { AutocompleteInputEmits, AutocompleteInputProps } from './autocomplete-parts.types';

defineOptions({ name: 'CckAutocompleteInput', inheritAttrs: false });

const props = withDefaults(defineProps<AutocompleteInputProps<T>>(), {
  modelValue: undefined,
  displayValue: undefined,
  as: 'input',
  asChild: false,
});
const emit = defineEmits<AutocompleteInputEmits>();

const ctx = useAutocompleteContext<T>('AutocompleteInput');
const themeAttrs = useThemeAttrs(autocompleteAnatomy);
const attrs = useAttrs();
const instance = getCurrentInstance();

// The Root reads the text this input binds and the label function it was given.
ctx.bindInput({
  displayValue: () => props.displayValue,
  boundText: () => (isPropWritten(instance, 'modelValue') ? props.modelValue : undefined),
  emitText: (text) => {
    emit('update:modelValue', text);
  },
});

// The FormField the input stands in is the Autocomplete's field, around the input or around the Root. A hosted input
// (a Chip list holds the field) and an input in a zone of a field report none. The Root reads it before it renders
// the input, so the server markup and the first client render agree.
const near = useFormFieldContext();
const inZone = inject(FIELD_ZONE_KEY, false);
ctx.reportInputField(ctx.hostedInput.value || inZone ? undefined : near);
onBeforeUnmount(() => {
  ctx.reportInputField(undefined);
});

// The list takes the name of the input, and the field's description joins the author's: the Root needs them.
const stringOf = (value: unknown): string | undefined => (typeof value === 'string' ? value : undefined);
function tell(): void {
  ctx.setInputAria({
    label: stringOf(attrs['aria-label']),
    labelledby: stringOf(attrs['aria-labelledby']),
    describedby: stringOf(attrs['aria-describedby']),
  });
}
tell();
onBeforeUpdate(tell);

// A click that a label of the field forwards to the input must not open the list.
let labelActivation: LabelActivation | undefined;
watch(
  ctx.inputElement,
  (element, _previous, onCleanup) => {
    if (!element) return;
    const activation = trackLabelActivation(element);
    labelActivation = activation;
    onCleanup(() => {
      activation.destroy();
      labelActivation = undefined;
    });
  },
  { flush: 'post' },
);

/**
 * A Chip list that hosts the input keeps its id, description and native state, and the input shows two `data-*` of
 * its own: `data-state` and `data-multiple`.
 */
function hostedAttrs(): Record<string, unknown> {
  const hosted = ctx.hostedInput.value;
  if (!hosted) return {};
  return {
    id: hosted.id,
    'aria-required': hosted['aria-required'],
    'aria-invalid': hosted['aria-invalid'],
    'aria-describedby': hosted['aria-describedby'],
    'data-multiple': '',
    'data-disabled': undefined,
    'data-readonly': undefined,
    'data-required': undefined,
    'data-invalid': undefined,
  };
}

// The machine's attributes win over the author's (they carry the author's `aria-*` already); the handlers are bound
// with the names Vue uses, and the author's listeners run first.
const bound = computed(() => {
  const machine = ctx.parts.value.input;
  const { readOnly, ...native } = omit(toVueListeners(machine), 'onInput', 'onClick', 'onKeydown', 'onBlur');
  return mergeProps(
    // A hosted input is the list's text box, so the theme record of the Autocomplete input does not reach it.
    ctx.hostedInput.value ? {} : themeAttrs.value.input,
    omit(
      attrs,
      'id',
      'name',
      'value',
      'role',
      'aria-expanded',
      'aria-controls',
      'aria-activedescendant',
      'aria-autocomplete',
      'aria-haspopup',
      'aria-required',
      'aria-invalid',
      'autocomplete',
    ),
    { ...native, ...(readOnly === undefined ? {} : { readonly: true }) },
    hostedAttrs(),
    {
      onInput: (event: Event) => {
        machine.onInput(event);
      },
      onClick: (event: MouseEvent) => {
        if (labelActivation?.consume()) return;
        machine.onClick(event);
      },
      onKeydown: (event: KeyboardEvent) => {
        // The list's dismiss layer answers Escape, so that a dialog around it stays open.
        if (event.key === 'Escape' && ctx.open.value && ctx.layerActive.value) return;
        machine.onKeyDown(event);
      },
      onFocus: () => {
        ctx.setFocused(true);
      },
      onBlur: (event: FocusEvent) => {
        // Chromium can take the focus before the Root knows that its `fieldset` is disabled. No user left the list.
        if ((event.currentTarget as Element).matches(':disabled')) ctx.closeQuietly();
        else if (!ctx.isFocusOutHeld()) machine.onBlur(event);
        ctx.setFocused(false);
        ctx.setTouched();
      },
    },
  );
});
const priorityAttrs = computed(() =>
  Object.keys(omit(ctx.parts.value.input, 'class', 'onInput', 'onClick', 'onKeyDown', 'onBlur')),
);

// A function ref hands over the instance; the element is read from it on every use.
function setInput(element: unknown): void {
  ctx.followInput(element as ComponentPublicInstance | null);
}
</script>

<template>
  <Primitive :ref="setInput" v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priorityAttrs" />
</template>
