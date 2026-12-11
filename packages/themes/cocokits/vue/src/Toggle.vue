<script setup lang="ts">
import { inject, useTemplateRef } from 'vue';
import { Toggle as BaseToggle, type ToggleEmits } from '@cocokits/vue/toggle';
import { provideThemeOptions } from '@cocokits/vue-core';
import { resolveInheritedValue } from '@cocokits/theme-cocokits';
import { forwardModels } from './forward-models';
import { toggleGroupThemeKey } from './theme-keys';
import type { ToggleProps } from './toggle.types';

defineOptions({ name: 'Toggle' });

// `undefined` lets the base decide each default.
const props = withDefaults(defineProps<ToggleProps>(), {
  modelValue: undefined,
  modelModifiers: undefined,
  defaultPressed: undefined,
  disabled: undefined,
  value: undefined,
  as: undefined,
  asChild: undefined,
  variant: undefined,
  color: undefined,
  size: undefined,
});
const emit = defineEmits<ToggleEmits>();

defineSlots<{
  /** The content of the Toggle: text and icons. An icon-only Toggle needs `aria-label` or `aria-labelledby`. */
  default?(): unknown;
}>();

// The base decides between controlled, local state and the start value: it gets the model only as the consumer wrote it.
const models = forwardModels(props, {
  modelValue: (value: boolean) => {
    emit('update:modelValue', value);
  },
});

const base = useTemplateRef<{ readonly element: Element | null }>('base');

defineExpose({
  /**
   * The DOM element of the Toggle: the `<button>`, or the element of the `as` component or the `asChild` child. It is
   * `null` before mount.
   *
   * @cckSemantic none
   * @remarks Templates reach the DOM node through the component ref.
   */
  get element(): Element | null {
    return base.value?.element ?? null;
  },
});

const group = inject(toggleGroupThemeKey, null);
provideThemeOptions('toggle', () => ({
  variant: props.variant,
  color: resolveInheritedValue(props.color, group?.().color),
  size: resolveInheritedValue(props.size, group?.().size),
}));
</script>

<template>
  <BaseToggle
    ref="base"
    v-bind="models()"
    :default-pressed="defaultPressed"
    :disabled="disabled"
    :value="value"
    :as="as"
    :as-child="asChild"
  >
    <slot />
  </BaseToggle>
</template>
