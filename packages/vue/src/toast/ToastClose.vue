<script setup lang="ts">
import { computed, h, mergeProps, useAttrs, useSlots, type VNode } from 'vue';
import { toastAnatomy } from '@cocokits/machines/toast';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { buttonPartKind, NON_NATIVE_DEFAULTS, nonNativePress, typedForKind } from '../internal/button-part';
import { toVueListeners } from '../internal/listeners';
import { omit } from '../internal/record';
import { Nodes, partIconNodes } from '../internal/own-content';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { useRootContext } from './toast.context';
import type { ToastCloseProps } from './toast.types';

defineOptions({ name: 'CckToastClose', inheritAttrs: false });

const props = withDefaults(defineProps<ToastCloseProps>(), { as: 'button', asChild: false });
defineSlots<{
  /**
   * The content of the button. When not set, the part shows the icon its theme names, else the default `close`. A
   * button with your own content needs `aria-label`, or the default text of `labels.close` names it.
   *
   * @example
   * <ToastClose aria-label="Dismiss">Dismiss</ToastClose>
   *
   * @cckSemantic toast.default
   */
  default?(): unknown;
}>();

const root = useRootContext('<ToastClose>');
const themeAttrs = useThemeAttrs(toastAnatomy);
const attrs = useAttrs();
const slots = useSlots();
const iconName = usePartIcon(toastAnatomy.block, 'close');
const kind = computed(() => buttonPartKind(props.as, props.asChild));
/** Whether the part merges onto its slot child: `asChild`, or `as="template"`, which means the same. */
const merges = computed(() => props.asChild || props.as === 'template');
// The author's own name wins over `labels.close`.
const named = computed(() => attrs['aria-label'] !== undefined || attrs['aria-labelledby'] !== undefined);
const machine = computed(() => {
  const close = typedForKind(kind.value, root.parts.value.close);
  return toVueListeners(named.value ? omit(close, 'aria-label') : close);
});
const bound = computed(() =>
  mergeProps(
    themeAttrs.value.close,
    kind.value === 'non-native' ? NON_NATIVE_DEFAULTS : {},
    attrs,
    machine.value,
    kind.value === 'non-native' ? nonNativePress() : {},
  ),
);
/** The content of the part: the author's, else its icon. With `asChild` the child's own children. */
const content = (own: VNode[] | undefined): VNode[] => partIconNodes(own, h(SvgIcon, { iconName: iconName.value }));
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="merges" :as-child-content="content">
    <slot v-if="merges" />
    <Nodes v-else :nodes="content(slots.default?.())" />
  </Primitive>
</template>
