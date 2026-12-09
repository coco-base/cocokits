<script setup lang="ts">
import {
  computed,
  createTextVNode,
  mergeProps,
  useAttrs,
  useSlots,
  useTemplateRef,
  type ComponentPublicInstance,
  type VNode,
} from 'vue';
import { progressAnatomy } from '@cocokits/machines/progress';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { Nodes, partIconNodes } from '../internal/own-content';
import { rootElementOf } from '../internal/root-element';
import { useProgressContext } from './progress.context';
import type { ProgressValueProps } from './progress.types';

defineOptions({ name: 'CckProgressValue', inheritAttrs: false });

const props = withDefaults(defineProps<ProgressValueProps>(), { as: 'span', asChild: false });
defineSlots<{
  /**
   * Your own content for the value. When not set, the part shows the value text, such as `42%`. Your content does
   * not change `aria-valuetext`.
   *
   * @example
   * <ProgressValue>4 of 12 files</ProgressValue>
   */
  default?(): unknown;
}>();

const parts = useProgressContext('ProgressValue');
const themeAttrs = useThemeAttrs(progressAnatomy);
const attrs = useAttrs();
const slots = useSlots();
/** Whether the part merges onto its slot child: `asChild`, or `as="template"`, which means the same. */
const merges = computed(() => props.asChild || props.as === 'template');
const machine = computed(() => {
  const { text, ...rest } = parts.value.value;
  return { text, rest };
});
/** The content of the part: the author's, else the value text. */
const content = (own: VNode[] | undefined): VNode[] =>
  partIconNodes(own, machine.value.text === '' ? undefined : createTextVNode(machine.value.text));
const bound = computed(() => mergeProps(themeAttrs.value.value, attrs, { ...machine.value.rest }));
const root = useTemplateRef<ComponentPublicInstance>('root');

defineExpose({
  /**
   * The DOM element of the part: the `<span>`, or the element of the `as` component or the `asChild` child. It is
   * `null` before mount.
   *
   * @example
   * <ProgressValue ref="part" />
   * <!-- In the script: const part = useTemplateRef('part'); then part.value?.element is the element. -->
   *
   * @cckSemantic none
   * @cckParity Templates reach the DOM node through the component ref.
   */
  get element(): Element | null {
    return rootElementOf(root.value);
  },
});
</script>

<template>
  <Primitive ref="root" v-bind="bound" :as="as" :as-child="merges" :as-child-content="content">
    <slot v-if="merges" />
    <Nodes v-else :nodes="content(slots.default?.())" />
  </Primitive>
</template>
