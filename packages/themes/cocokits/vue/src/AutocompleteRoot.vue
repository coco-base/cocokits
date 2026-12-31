<script setup lang="ts" generic="T = string, M extends boolean = false, R extends boolean = boolean">
import { inject, useTemplateRef } from 'vue';
import { AutocompleteRoot as BaseAutocompleteRoot, type AutocompleteRootEmits } from '@cocokits/vue/autocomplete';
import { provideThemeOptions } from '@cocokits/vue-core';
import { resolveInheritedValue } from '@cocokits/theme-cocokits';
import { forwardModels } from './forward-models';
import { formFieldThemeKey } from './theme-keys';
import type { AutocompleteRootProps } from './autocomplete.types';

defineOptions({ name: 'AutocompleteRoot' });

// `undefined` lets the base decide each default.
const props = withDefaults(defineProps<AutocompleteRootProps<T, M, R>>(), {
  modelValue: undefined,
  defaultValue: undefined,
  open: undefined,
  defaultOpen: undefined,
  multiple: undefined,
  requireSelection: undefined,
  autoHighlight: undefined,
  ignoreFilter: undefined,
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
  size: undefined,
  indicator: undefined,
});
const emit = defineEmits<AutocompleteRootEmits<T, M, R>>();

defineSlots<{
  /** The input and the list. It receives `modelValue` and `open`. */
  default?(props: {
    /**
     * The chosen value: a `T` or `null`, or a list of `T` with `multiple`.
     *
     * @cckSemantic none
     * @cckParity Slot prop: the model of the root.
     * @remarks Slot prop: the model of the root.
     */
    modelValue: unknown;
    /**
     * Whether the list is open.
     *
     * @cckSemantic none
     * @cckParity Slot prop: the open state of the root.
     * @remarks Slot prop: the open state of the root.
     */
    open: boolean;
  }): unknown;
}>();

// The base root decides between controlled, local state and the `default*` props: it gets the models only as the
// consumer wrote them.
const models = forwardModels(props, {
  modelValue: (value: AutocompleteRootEmits<T, M, R>['update:modelValue'][0]) => {
    emit('update:modelValue', value);
  },
  open: (value: boolean) => {
    emit('update:open', value);
  },
});

const field = inject(formFieldThemeKey, null);
provideThemeOptions('autocomplete', () => ({
  size: resolveInheritedValue(props.size, field?.().size),
  indicator: props.indicator,
}));

const base = useTemplateRef<{ element: HTMLElement | null }>('base');
defineExpose({
  /**
   * The input element of the base Autocomplete. `null` before mount.
   *
   * @cckSemantic none
   * @remarks Templates reach the DOM node through the component ref.
   */
  get element(): HTMLElement | null {
    return base.value?.element ?? null;
  },
});
</script>

<template>
  <BaseAutocompleteRoot
    ref="base"
    v-bind="models()"
    :default-value="defaultValue"
    :default-open="defaultOpen"
    :multiple="multiple"
    :require-selection="requireSelection"
    :auto-highlight="autoHighlight"
    :ignore-filter="ignoreFilter"
    :by="by"
    :item-to-string-value="itemToStringValue"
    :option-config="optionConfig"
    :labels="labels"
    :disabled="disabled"
    :readonly="readonly"
    :required="required"
    :invalid="invalid"
    :touched="touched"
    :dirty="dirty"
    :submitted="submitted"
    :name="name"
    :form="form"
  >
    <template #default="slotProps">
      <slot v-bind="slotProps" />
    </template>
  </BaseAutocompleteRoot>
</template>
