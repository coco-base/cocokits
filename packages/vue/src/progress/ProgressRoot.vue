<script setup lang="ts">
import {
  computed,
  mergeProps,
  onBeforeUnmount,
  onMounted,
  provide,
  useAttrs,
  useId,
  useTemplateRef,
  watch,
  type ComponentPublicInstance,
} from 'vue';
import {
  PROGRESS_NAME_WARNING,
  getProgressProps,
  getProgressValueText,
  progressAnatomy,
} from '@cocokits/machines/progress';
import { isDevelopment, Primitive, useLocale, useThemeAttrs } from '@cocokits/vue-core';
import { hasAccessibleName } from '@cocokits/utils';
import { rootElementOf } from '../internal/root-element';
import { useProgressConfig } from './progress.config';
import { PROGRESS_KEY } from './progress.context';
import type { ProgressRootProps } from './progress.types';

defineOptions({ name: 'CckProgressRoot', inheritAttrs: false });

const props = withDefaults(defineProps<ProgressRootProps>(), {
  value: undefined,
  min: undefined,
  max: undefined,
  format: undefined,
  locale: undefined,
  getValueLabel: undefined,
  id: undefined,
  ariaLabel: undefined,
  ariaLabelledby: undefined,
  as: 'span',
  asChild: false,
});
defineSlots<{
  /**
   * The `ProgressTrack`, `ProgressLabel` and `ProgressValue` of the progress. When not set, the progress is empty.
   *
   * @example
   * <ProgressRoot :value="40" aria-label="Upload">
   *   <ProgressTrack><ProgressIndicator /></ProgressTrack>
   * </ProgressRoot>
   */
  default?(): unknown;
}>();

const attrs = useAttrs();
const themeAttrs = useThemeAttrs(progressAnatomy);
const generatedId = useId();
const config = useProgressConfig(() => ({ format: props.format }));
const locale = useLocale(() => props.locale);

const parts = computed(() =>
  getProgressProps({
    id: props.id ?? generatedId,
    value: props.value,
    min: props.min,
    max: props.max,
    valueText: getProgressValueText({
      value: props.value,
      min: props.min,
      max: props.max,
      locale: locale.value,
      format: config.value.format,
      getValueLabel: props.getValueLabel,
    }),
    ariaLabel: props.ariaLabel,
    ariaLabelledby: props.ariaLabelledby,
  }),
);
provide(PROGRESS_KEY, parts);

// The machine's props come last, so an author's `role` or `aria-value*` attribute never replaces them.
// An empty `style` is left out, so an indeterminate progress has no `style` attribute of its own.
const bound = computed(() => {
  const { style, ...machine } = parts.value.root;
  return mergeProps(themeAttrs.value.root, attrs, machine, style === undefined ? {} : { style });
});
const root = useTemplateRef<ComponentPublicInstance>('root');

// Development only: each warning of the machine is logged when it appears; the name is checked one frame after mount.
let frame: number | undefined;
onMounted(() => {
  if (!isDevelopment()) return;
  watch(
    () => parts.value.warnings.join('\n'),
    (warning) => {
      for (const message of warning.split('\n')) if (message !== '') console.warn(message);
    },
    { immediate: true },
  );
  if (typeof requestAnimationFrame !== 'function') return;
  frame = requestAnimationFrame(() => {
    const element = rootElementOf(root.value);
    if (element && element.getAttribute('aria-hidden') !== 'true' && !hasAccessibleName(element)) {
      console.warn(PROGRESS_NAME_WARNING);
    }
  });
});
onBeforeUnmount(() => {
  if (frame !== undefined) cancelAnimationFrame(frame);
});

defineExpose({
  /**
   * The DOM element of the progress: the `<span>`, or the element of the `as` component or the `asChild` child. It
   * is `null` before mount.
   *
   * @example
   * <ProgressRoot ref="progress">...</ProgressRoot>
   * <!-- In the script: const progress = useTemplateRef('progress'); then progress.value?.element is the element. -->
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
  <Primitive ref="root" v-bind="bound" :as="as" :as-child="asChild"><slot /></Primitive>
</template>
