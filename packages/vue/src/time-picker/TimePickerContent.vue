<script setup lang="ts">
import { computed, inject, mergeProps, onBeforeUnmount, onMounted, provide, shallowRef, useAttrs, watch } from 'vue';
import type { ComponentPublicInstance } from 'vue';
import { createTriggerDismissLayer, type DismissLayer } from '@cocokits/cdk/dismissal';
import { startOverlayPosition, type OverlayAlign, type OverlaySide } from '@cocokits/cdk/positioning';
import { createPresence } from '@cocokits/cdk/presence';
import { timePickerAnatomy } from '@cocokits/machines/time-picker';
import { Portal, Primitive, useDirection, useThemeAttrs, type PointerDownOutsideEvent } from '@cocokits/vue-core';
import { dismissRefused } from '../internal/dismiss-handlers';
import { DISMISS_LAYER_KEY } from '../internal/dismiss-layer';
import { toVueListeners } from '../internal/listeners';
import { omit } from '../internal/record';
import { rootElementOf } from '../internal/root-element';
import { useScopeAttrs } from '../internal/scope-attrs';
import { useTimePickerContext } from './time-picker.context';
import { TimePickerOptions } from './TimePickerOptions';
import type { TimePickerContentEmits, TimePickerContentProps } from './time-picker.types';

defineOptions({ name: 'CckTimePickerContent', inheritAttrs: false });

const props = withDefaults(defineProps<TimePickerContentProps>(), {
  side: 'bottom',
  align: 'start',
  as: 'div',
  asChild: false,
});
const emit = defineEmits<TimePickerContentEmits>();
defineSlots<{
  /**
   * Replaces the options. When not set, the list draws one option for each time.
   *
   * @example
   * <TimePickerContent>No times today</TimePickerContent>
   * @cckSemantic time-picker.default
   */
  default?(): unknown;
}>();

const ctx = useTimePickerContext('TimePickerContent');
const themeAttrs = useThemeAttrs(timePickerAnatomy);
const direction = useDirection();
const attrs = useAttrs();
const scopeAttrs = useScopeAttrs();

// The side and alignment after flip and shift; the requested ones until the first measure.
const placement = shallowRef<{ side: OverlaySide; align: OverlayAlign } | null>(null);
// Whether the list is gone from the document as far as the open state goes: no exit animation is running.
const presenceGone = shallowRef(true);

/** The names the machine owns on the list; an author's value can never replace them. */
const RESERVED = [
  'id',
  'tabindex',
  'role',
  'aria-labelledby',
  'aria-label',
  'data-state',
  'data-side',
  'data-align',
  'class',
];
const bound = computed(() =>
  mergeProps(
    themeAttrs.value.content,
    omit(attrs, ...RESERVED),
    scopeAttrs,
    toVueListeners(omit(ctx.parts.value.content, 'class', 'data-side', 'data-align')),
    {
      class: [ctx.parts.value.content.class, attrs.class],
      'data-side': placement.value?.side ?? props.side,
      'data-align': placement.value?.align ?? props.align,
    },
  ),
);
const priorityAttrs = RESERVED;

function setContent(instance: unknown): void {
  ctx.contentElement.value = rootElementOf(instance as ComponentPublicInstance | null) as HTMLElement | null;
}

// A list opened inside another overlay registers as its child layer.
const parentLayer = inject(DISMISS_LAYER_KEY, undefined);
const ownLayer = shallowRef<DismissLayer | null>(null);
provide(DISMISS_LAYER_KEY, ownLayer);

// The list stays in the document after it closes until the exit animation has finished.
const presence = createPresence({
  getElement: () => ctx.contentElement.value,
  onStateChange: (next) => {
    presenceGone.value = next === 'unmounted';
    ctx.mounted.value = !presenceGone.value;
    if (next === 'unmounted') placement.value = null;
  },
});
onMounted(() => {
  // Nothing is mounted on the server or in the first client render, so the markup matches.
  if (ctx.open.value) presence.setOpen(true);
});
watch(
  ctx.open,
  (open) => {
    presence.setOpen(open);
    ctx.mounted.value = !presenceGone.value;
  },
  { flush: 'post' },
);
onBeforeUnmount(() => {
  presence.destroy();
  ctx.mounted.value = false;
});

const handlers = {
  escapeKeyDown: (event: KeyboardEvent) => {
    emit('escapeKeyDown', event);
  },
  pointerDownOutside: (event: PointerDownOutsideEvent) => {
    emit('pointerDownOutside', event);
  },
};

// While the list is open: the dismiss layer. Focus stays where it is, so there are no guards and no focus to return.
// Escape and a press outside are asked inside the layer walk, so a refusal keeps the layers below open.
watch(
  [ctx.open, ctx.contentElement],
  ([open, element], _previous, onCleanup) => {
    if (!open || !element) return;
    const { layer, stop } = createTriggerDismissLayer({
      trigger: () => ctx.triggerElement.value,
      inside: () => [ctx.rootElement.value, ctx.anchorElement.value, ctx.contentElement.value],
      parent: () => parentLayer?.value ?? null,
      escape: (intent) => {
        if (dismissRefused(intent, handlers)) return false;
        ctx.send({ type: 'LIST.DISMISS', reason: 'escape', event: intent.event });
        return true;
      },
      press: (intent) => {
        if (dismissRefused(intent, handlers)) return false;
        ctx.send({ type: 'LIST.DISMISS', reason: 'outside-press', event: intent.event });
        return true;
      },
      holdFocusOut: ctx.holdFocusOut,
    });
    ownLayer.value = layer;
    ctx.layerActive.value = true;
    onCleanup(() => {
      stop();
      ownLayer.value = null;
      ctx.layerActive.value = false;
    });
  },
  { flush: 'post' },
);

// The highlighted option scrolls into view at the nearest edge after an open or a key move. An open waits until the
// list is placed: before that it has no final width and no height limit, so there is nothing to scroll.
let revealed = 0;
watch(
  [ctx.reveal, ctx.contentElement, placement],
  ([tick, content, placed]) => {
    if (tick === revealed || !content || !placed) return;
    revealed = tick;
    content.querySelector('[data-highlighted]')?.scrollIntoView({ block: 'nearest' });
  },
  { flush: 'post' },
);

// Positioning restarts when the wanted side or alignment or the anchor changes.
watch(
  [ctx.open, ctx.contentElement, ctx.anchorElement, () => props.side, () => props.align],
  ([open, element, anchor, side, align], _previous, onCleanup) => {
    if (!open || !element) return;
    onCleanup(
      startOverlayPosition({
        getAnchor: () => anchor ?? ctx.rootElement.value,
        getContent: () => ctx.contentElement.value,
        side,
        align,
        getDirection: () => direction.value,
        onPlacementChange: (next) => {
          placement.value = next;
        },
      }),
    );
  },
  { flush: 'post' },
);
</script>

<template>
  <Portal :open="ctx.mounted.value" :get-trigger="() => ctx.triggerElement.value">
    <Primitive :ref="setContent" v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priorityAttrs">
      <slot><TimePickerOptions /></slot>
    </Primitive>
  </Portal>
</template>
