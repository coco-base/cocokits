<script setup lang="ts" generic="T extends ChipListEntry = string">
import { inject, provide, useTemplateRef } from 'vue';
import { ChipList as BaseChipList, type ChipListEmits, type ChipListEntry } from '@cocokits/vue/chip-list';
import { provideThemeOptions } from '@cocokits/vue-core';
import { resolveInheritedValue } from '@cocokits/theme-cocokits';
import { forwardModels } from './forward-models';
import { chipListThemeKey, formFieldThemeKey } from './theme-keys';
import type { ChipListProps } from './chip-list.types';

defineOptions({ name: 'ChipList' });

// `undefined` lets the base decide each default.
const props = withDefaults(defineProps<ChipListProps<T>>(), {
  id: undefined,
  ariaDescribedby: undefined,
  ariaLabel: undefined,
  ariaLabelledby: undefined,
  placeholder: undefined,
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
  modelModifiers: undefined,
  defaultValue: undefined,
  as: undefined,
  asChild: undefined,
  size: undefined,
});
const emit = defineEmits<ChipListEmits<T>>();

defineSlots<{
  /** The chips written in the list, or with `asChild` the one child the root merges onto. When not set, the list draws its chips. */
  default?(): unknown;
}>();

// The base decides between controlled, local state and the start value: it gets the model only as the consumer wrote it.
const models = forwardModels(props, {
  modelValue: (value: T[]) => {
    emit('update:modelValue', value);
  },
});

const base = useTemplateRef<{
  focus(options?: FocusOptions): void;
  reset(): void;
  readonly element: Element | null;
  readonly inputElement: HTMLInputElement | null;
}>('base');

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
    base.value?.focus(options);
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
    base.value?.reset();
  },
  /**
   * The DOM element of the root: the `<div>`, or the element of the `as` component or the `asChild` child. It is
   * `null` before mount.
   *
   * @cckSemantic none
   * @remarks Templates reach the DOM node through the component ref.
   */
  get element(): Element | null {
    return base.value?.element ?? null;
  },
  /**
   * The native text box. It is `null` before mount.
   *
   * @cckSemantic none
   * @remarks Templates reach the DOM node through the component ref.
   */
  get inputElement(): HTMLInputElement | null {
    return base.value?.inputElement ?? null;
  },
});

const field = inject(formFieldThemeKey, null);
const size = () => resolveInheritedValue(props.size, field?.().size);
provideThemeOptions('chip-list', () => ({ size: size() }));
// The chips written inside that set no size of their own take it.
provide(chipListThemeKey, () => ({ size: size() }));
</script>

<template>
  <BaseChipList
    ref="base"
    v-bind="models()"
    :default-value="defaultValue"
    :id="id"
    :aria-describedby="ariaDescribedby"
    :aria-label="ariaLabel"
    :aria-labelledby="ariaLabelledby"
    :placeholder="placeholder"
    :name="name"
    :form="form"
    :add-on-blur="addOnBlur"
    :add-on-paste="addOnPaste"
    :delimiter="delimiter"
    :max="max"
    :disabled="disabled"
    :readonly="readonly"
    :required="required"
    :invalid="invalid"
    :pending="pending"
    :hidden="hidden"
    :touched="touched"
    :dirty="dirty"
    :submitted="submitted"
    :as="as"
    :as-child="asChild"
    @blur="(event: FocusEvent) => emit('blur', event)"
  >
    <slot />
  </BaseChipList>
</template>
