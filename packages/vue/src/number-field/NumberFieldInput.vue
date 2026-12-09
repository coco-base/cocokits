<script setup lang="ts">
import { computed, mergeProps, useAttrs, type ComponentPublicInstance } from 'vue';
import { formFieldStateAttrs } from '@cocokits/machines/form-field';
import { applyNumberFieldEdit, numberFieldAnatomy } from '@cocokits/machines/number-field';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { omit } from '../internal/record';
import { rootElementOf } from '../internal/root-element';
import { useNumberFieldContext } from './number-field.context';
import type { NumberFieldInputProps } from './number-field.types';

defineOptions({ name: 'CckNumberFieldInput', inheritAttrs: false });

const props = withDefaults(defineProps<NumberFieldInputProps>(), {
  inputmode: undefined,
  ariaDescribedby: undefined,
  as: 'input',
  asChild: false,
});

defineSlots<{
  /**
   * The one child the input merges onto, used with `asChild` only. When not set, the input renders its own native
   * `<input>`.
   *
   * @cckSemantic none
   * @cckParity Only this framework merges the part onto a child with `asChild`.
   *
   * @example
   * <NumberFieldInput as-child aria-label="Quantity"><input /></NumberFieldInput>
   */
  default?(): unknown;
}>();

const ctx = useNumberFieldContext('NumberFieldInput');
const themeAttrs = useThemeAttrs(numberFieldAnatomy);
const attrs = useAttrs();

/** Attributes the field owns: the facts of the machine, the id, the value and the type. */
const OWNED = ['id', 'name', 'type', 'role', 'value', ...formFieldStateAttrs];

/** The author's ids come first, then the field's, as on every control. */
const described = computed(() => {
  const ids = [props.ariaDescribedby, ctx.parts.value.input['aria-describedby']].filter(Boolean).join(' ');
  return ids === '' ? undefined : ids;
});

/** The attrs are not reactive, so the template reads them through a function. The machine's facts win. */
const bound = (): Record<string, unknown> => {
  const machine = ctx.parts.value.input;
  return mergeProps(
    themeAttrs.value.input,
    omit(attrs, ...OWNED),
    omit(machine, 'class', 'value', 'inputmode', 'aria-describedby'),
    {
      inputmode: props.inputmode ?? machine.inputmode,
      'aria-describedby': described.value,
      class: machine.class,
      onInput: (event: Event) => {
        ctx.onType((event.target as HTMLInputElement).value);
      },
      onFocus: ctx.onFocus,
      onBlur: ctx.onBlur,
      onKeydown: ctx.onKeydown,
      onBeforeinput,
    },
  );
};
// The machine's facts win over an `asChild` child's own props.
const priorityAttrs = computed(() =>
  Object.keys(omit(ctx.parts.value.input, 'class', 'value')).concat('inputmode', 'aria-describedby'),
);
/** The value the element shows: the typed text, else the formatted number. */
const content = (): Record<string, unknown> => ({ value: ctx.text.value });

/** The typing filter: an edit whose text can not become a number does not enter. */
function onBeforeinput(event: Event): void {
  const edit = event as InputEvent;
  const element = edit.target as HTMLInputElement;
  if (!edit.inputType.startsWith('insert')) return;
  const inserted = edit.data ?? edit.dataTransfer?.getData('text/plain') ?? '';
  const { value, selectionStart, selectionEnd } = element;
  const nextText = applyNumberFieldEdit(value, selectionStart ?? value.length, selectionEnd ?? value.length, inserted);
  if (!ctx.isEditAllowed({ inputType: edit.inputType, isComposing: edit.isComposing, nextText })) {
    event.preventDefault();
  }
}

// A function ref hands over the instance; the element is read from it, so it follows an `asChild` child.
function setInput(instance: unknown): void {
  ctx.input.value = rootElementOf(instance as ComponentPublicInstance | null) as HTMLInputElement | null;
}
</script>

<template>
  <Primitive
    :ref="setInput"
    v-bind="{ ...bound(), ...content() }"
    :as="as"
    :as-child="asChild || as === 'template'"
    :priority-attrs="priorityAttrs"
  >
    <slot v-if="asChild || as === 'template'" />
  </Primitive>
</template>
