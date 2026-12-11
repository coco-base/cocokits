<script setup lang="ts">
import { computed, mergeProps, useAttrs } from 'vue';
import { getSliderPointer, getSliderProps, sliderAnatomy } from '@cocokits/machines/slider';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { useSliderContext } from './slider.context';
import type { SliderTrackProps } from './slider.types';

defineOptions({ name: 'CckSliderTrack', inheritAttrs: false });

withDefaults(defineProps<SliderTrackProps>(), { as: 'span', asChild: false });
defineSlots<{
  /**
   * The range and the thumbs. When not set, the track is empty.
   *
   * @example
   * <SliderTrack>
   *   <SliderRange />
   *   <SliderThumb />
   * </SliderTrack>
   *
   * @cckSemantic slider.default
   */
  default?(): unknown;
}>();

const ctx = useSliderContext('SliderTrack');
const attrs = useAttrs();
const themeAttrs = useThemeAttrs(sliderAnatomy);
const track = computed(() => getSliderProps(ctx.state.value, () => undefined, ctx.field.value).track);

const isInput = (event: Event): boolean => (event.target as Element).localName === 'input';

// The machine gets the pointer along the axis and the box of the track, and never reads the layout.
function measure(event: PointerEvent): ReturnType<typeof getSliderPointer> {
  return getSliderPointer(ctx.orientation.value, event, (event.currentTarget as HTMLElement).getBoundingClientRect());
}

const handlers = {
  onPointerdown(event: PointerEvent): void {
    if (event.defaultPrevented) return;
    const result = ctx.dispatch({
      type: 'TRACK.POINTER_DOWN',
      ...measure(event),
      pointerId: event.pointerId,
      button: event.button,
      targetIsInput: isInput(event),
      event,
    });
    if (result.capture === true) (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  },
  onPointermove(event: PointerEvent): void {
    if (ctx.gesture.value?.kind !== 'pointer') return;
    ctx.dispatch({ type: 'TRACK.POINTER_MOVE', ...measure(event), pointerId: event.pointerId, event });
  },
  onPointerup(event: PointerEvent): void {
    if (ctx.gesture.value?.kind !== 'pointer') return;
    ctx.dispatch({ type: 'TRACK.POINTER_UP', pointerId: event.pointerId, event });
  },
  onPointercancel(event: PointerEvent): void {
    if (ctx.gesture.value?.kind !== 'pointer') return;
    ctx.dispatch({ type: 'TRACK.POINTER_UP', pointerId: event.pointerId, event });
  },
  // A press on the track must not move the focus away from the thumb the machine focuses.
  onMousedown(event: MouseEvent): void {
    if (!isInput(event)) event.preventDefault();
  },
};

// The attrs are not reactive, so the template reads them through a function. A consumer listener runs first.
const bound = (): Record<string, unknown> => mergeProps(themeAttrs.value.track, attrs, handlers, { ...track.value });
</script>

<template>
  <Primitive v-bind="bound()" :as="as" :as-child="asChild" :priority-attrs="['data-orientation']">
    <slot />
  </Primitive>
</template>
