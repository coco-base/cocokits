<script setup lang="ts">
import { computed, mergeProps, useAttrs, useSlots } from 'vue';
import { toastAnatomy } from '@cocokits/machines/toast';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { buttonPartKind, NON_NATIVE_DEFAULTS, nonNativePress, typedForKind } from '../internal/button-part';
import { isEmptyContent } from '../internal/own-content';
import { toVueListeners } from '../internal/listeners';
import { useRootContext } from './toast.context';
import type { ToastActionProps } from './toast.types';

defineOptions({ name: 'CckToastAction', inheritAttrs: false });

const props = withDefaults(defineProps<ToastActionProps>(), { as: 'button', asChild: false });
defineSlots<{
  /**
   * The label of the button. When not set, the part shows the `actionProps.label` of the toast and renders nothing
   * when the toast has no action.
   *
   * @example
   * <ToastAction>Undo</ToastAction>
   *
   * @cckSemantic toast.default
   */
  default?(): unknown;
}>();

const root = useRootContext('<ToastAction>');
const themeAttrs = useThemeAttrs(toastAnatomy);
const attrs = useAttrs();
const slots = useSlots();
const kind = computed(() => buttonPartKind(props.as, props.asChild));
const hasContent = (): boolean => !isEmptyContent(slots.default?.());
const shown = (): boolean => props.asChild || hasContent() || root.toast.value.actionProps !== undefined;
// Only a native button gets `type`; another element gets the button role, a tab stop and the keys.
const bound = computed(() =>
  mergeProps(
    themeAttrs.value.action,
    kind.value === 'non-native' ? NON_NATIVE_DEFAULTS : {},
    attrs,
    toVueListeners(typedForKind(kind.value, root.parts.value.action)),
    kind.value === 'non-native' ? nonNativePress() : {},
  ),
);
</script>

<template>
  <Primitive v-if="shown()" v-bind="bound" :as="as" :as-child="asChild">
    <slot v-if="hasContent()" />
    <template v-else>{{ root.toast.value.actionProps?.label }}</template>
  </Primitive>
</template>
