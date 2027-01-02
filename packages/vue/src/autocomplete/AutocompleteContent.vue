<script setup lang="ts">
import {
  computed,
  inject,
  mergeProps,
  onBeforeUnmount,
  onMounted,
  provide,
  shallowRef,
  useAttrs,
  watch,
  type ComponentPublicInstance,
} from 'vue';
import { createTriggerDismissLayer, type DismissLayer } from '@cocokits/cdk/dismissal';
import { startOverlayPosition, type OverlayAlign, type OverlaySide } from '@cocokits/cdk/positioning';
import { createPresence } from '@cocokits/cdk/presence';
import { autocompleteAnatomy, getAutocompleteProps } from '@cocokits/machines/autocomplete';
import { Portal, Primitive, provideDirection, useDirection, useThemeAttrs } from '@cocokits/vue-core';
import { DISMISS_LAYER_KEY } from '../internal/dismiss-layer';
import { toVueListeners } from '../internal/listeners';
import { rootElementOf } from '../internal/root-element';
import { useScopeAttrs } from '../internal/scope-attrs';
import { useRevealHighlighted } from '../internal/use-reveal-highlighted';
import { useAutocompleteContext } from './autocomplete.context';
import type { AutocompleteContentProps } from './autocomplete-parts.types';

defineOptions({ name: 'CckAutocompleteContent', inheritAttrs: false });

const props = withDefaults(defineProps<AutocompleteContentProps>(), {
  side: 'bottom',
  align: 'start',
  as: 'div',
  asChild: false,
});
defineSlots<{
  /**
   * The list: `AutocompleteItem`, `AutocompleteGroup`, `AutocompleteSeparator` and `AutocompleteEmpty` elements. When not set, the list is empty.
   *
   * @example
   * <AutocompleteContent>
   *   <AutocompleteItem value="Apple">
   *     <AutocompleteItemText>Apple</AutocompleteItemText>
   *   </AutocompleteItem>
   *   <AutocompleteEmpty>No fruit found</AutocompleteEmpty>
   * </AutocompleteContent>
   */
  default?(): unknown;
}>();

const ctx = useAutocompleteContext<unknown>('AutocompleteContent');
const themeAttrs = useThemeAttrs(autocompleteAnatomy);
const direction = useDirection();
provideDirection(direction);
const attrs = useAttrs();
const scopeAttrs = useScopeAttrs();

// The side and alignment after flip and shift; the requested ones until the first measure.
const placement = shallowRef<{ side: OverlaySide; align: OverlayAlign } | null>(null);
// Whether the list is gone from the document as far as the open state goes: no exit animation is running.
const presenceGone = shallowRef(true);

// The list is named by its own `aria-label` or `aria-labelledby`, else like the input.
const machine = computed(() => {
  const { content } = getAutocompleteProps(
    {
      ...ctx.state.value,
      listAriaLabel: typeof attrs['aria-label'] === 'string' ? attrs['aria-label'] : undefined,
      listLabelledBy: typeof attrs['aria-labelledby'] === 'string' ? attrs['aria-labelledby'] : undefined,
    },
    ctx.send,
    ctx.field.value,
  );
  return {
    ...content,
    'data-side': placement.value?.side ?? props.side,
    'data-align': placement.value?.align ?? props.align,
  };
});
const bound = computed(() =>
  mergeProps(
    themeAttrs.value.content,
    attrs,
    scopeAttrs,
    Object.fromEntries(Object.entries(toVueListeners(machine.value)).filter(([, value]) => value !== undefined)),
  ),
);
const priorityAttrs = [
  'id',
  'role',
  'aria-multiselectable',
  'aria-labelledby',
  'aria-label',
  'data-state',
  'data-multiple',
  'data-empty',
  'data-side',
  'data-align',
  'hidden',
];

function setContent(instance: unknown): void {
  ctx.contentElement.value = rootElementOf(instance as ComponentPublicInstance | null) as HTMLElement | null;
}

// A list opened inside another overlay registers as its child layer.
const parentLayer = inject(DISMISS_LAYER_KEY, undefined);
const ownLayer = shallowRef<DismissLayer | null>(null);
provide(DISMISS_LAYER_KEY, ownLayer);

// The list stays in the document after it closes until the exit animation has finished. The server and the first
// client render hold no list, so the markup matches.
const presence = createPresence({
  getElement: () => ctx.contentElement.value,
  onStateChange: (next) => {
    presenceGone.value = next === 'unmounted';
    ctx.mounted.value = !presenceGone.value;
    if (next === 'unmounted') placement.value = null;
  },
});
onMounted(() => {
  if (ctx.open.value) presence.setOpen(true);
});
watch(
  ctx.open,
  (open) => {
    presence.setOpen(open);
  },
  { flush: 'post' },
);
onBeforeUnmount(() => {
  presence.destroy();
  ctx.mounted.value = false;
});

// While the list is open: the dismiss layer. It starts after the list is in the document. Focus stays in the input the
// whole time, so there are no guards and no focus to return.
watch(
  [ctx.open, ctx.contentElement],
  ([open, element], _previous, onCleanup) => {
    if (!open || !element) return;
    const { layer, stop } = createTriggerDismissLayer({
      trigger: () => ctx.inputElement.value,
      inside: () => [ctx.inputElement.value, ctx.anchorElement.value, ctx.clearElement.value, ctx.contentElement.value],
      parent: () => parentLayer?.value ?? null,
      escape: (intent) => {
        ctx.send({ type: 'LIST.DISMISS', reason: 'escape', event: intent.event });
        return true;
      },
      press: (intent) => {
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

useRevealHighlighted(ctx.contentElement, ctx.reveal, placement);

// Positioning restarts when the wanted side or alignment or the anchor changes.
watch(
  [ctx.open, ctx.contentElement, ctx.anchorElement, () => props.side, () => props.align],
  ([open, element, anchor, side, align], _previous, onCleanup) => {
    if (!open || !element) return;
    onCleanup(
      startOverlayPosition({
        getAnchor: () => anchor ?? ctx.inputElement.value,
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
  <Portal :open="ctx.mounted.value" :get-trigger="() => ctx.inputElement.value">
    <Primitive :ref="setContent" v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priorityAttrs">
      <slot />
    </Primitive>
  </Portal>
</template>
