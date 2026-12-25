<script setup lang="ts">
import { h, mergeProps, onBeforeUnmount, onMounted, useAttrs, type VNode } from 'vue';
import {
  getSliderProps,
  sliderAnatomy,
  type SliderThumbAuthor,
  type SliderThumbIndex,
} from '@cocokits/machines/slider';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { choiceInputProps } from '../internal/choice-attrs';
import { toVueListeners } from '../internal/listeners';
import { pick } from '../internal/record';
import { useSliderContext } from './slider.context';
import type { SliderThumbProps } from './slider.types';

defineOptions({ name: 'CckSliderThumb', inheritAttrs: false });

const props = withDefaults(defineProps<SliderThumbProps>(), {
  index: 0,
  id: undefined,
  name: undefined,
  ariaLabel: undefined,
  ariaLabelledby: undefined,
  ariaValuetext: undefined,
  as: 'span',
  asChild: false,
});

defineSlots<{
  /**
   * The element to render as the thumb, with `asChild`. The thumb merges onto it and puts the input inside it.
   * When not set, the thumb renders its own element, and the slot is not used.
   *
   * @example
   * <SliderThumb as-child><b /></SliderThumb>
   *
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   */
  default?(): unknown;
}>();

const ctx = useSliderContext('SliderThumb');
const attrs = useAttrs();
const themeAttrs = useThemeAttrs(sliderAnatomy);

/** The attributes the machine owns on the input: a value the author passes for them is ignored. */
const INPUT_RESERVED = ['aria-invalid', 'aria-readonly', 'aria-orientation', 'type'];

// The machine call of this thumb: it knows what the author wrote on it. The attrs are not reactive, so the
// template reads this through a function.
function machine(): ReturnType<typeof getSliderProps> {
  const place: SliderThumbIndex = props.index;
  const author: SliderThumbAuthor = {
    id: props.id,
    name: props.name,
    ariaLabel: props.ariaLabel,
    ariaLabelledBy: props.ariaLabelledby,
    ariaValueText: props.ariaValuetext,
  };
  const thumbs = place === 0 ? [author] : [undefined, author];
  return getSliderProps({ ...ctx.state.value, thumbs }, ctx.dispatch, ctx.field.value);
}

// One function for the life of the part, so the root is not told again on every render.
let registered: SliderThumbIndex | undefined;
function setInput(node: unknown): void {
  const element = node instanceof HTMLInputElement ? node : null;
  if (element) {
    registered = props.index;
    ctx.setInput(registered, element);
  } else if (registered !== undefined) {
    ctx.setInput(registered, null);
    registered = undefined;
  }
}

function inputProps(): Record<string, unknown> {
  return choiceInputProps(attrs, {
    theme: themeAttrs.value.input,
    declared: {},
    machine: toVueListeners(machine().input(props.index)) as { class: string },
    reserved: INPUT_RESERVED,
    own: { ref: setInput },
  });
}

const thumbProps = (): Record<string, unknown> =>
  mergeProps(themeAttrs.value.thumb, pick(attrs, 'class', 'style'), { ...machine().thumb(props.index) });

const inputNodes = (): VNode[] => [h('input', inputProps())];
/** Renders nodes made in the parent's render, so a changed slot re-renders them. */
const Nodes = (nodeProps: { nodes: VNode[] }): VNode[] => nodeProps.nodes;

let unregister: (() => void) | undefined;
onMounted(() => {
  unregister = ctx.registerThumb(() => ({ index: props.index, id: props.id }));
});
onBeforeUnmount(() => {
  unregister?.();
  unregister = undefined;
});
</script>

<template>
  <Primitive
    v-bind="thumbProps()"
    :as="as"
    :as-child="asChild"
    :priority-attrs="['data-orientation']"
    :as-child-content="inputNodes"
  >
    <slot v-if="asChild" />
    <Nodes v-else :nodes="inputNodes()" />
  </Primitive>
</template>
