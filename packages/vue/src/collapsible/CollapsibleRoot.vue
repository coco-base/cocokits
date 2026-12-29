<script setup lang="ts">
import { computed, mergeProps, onBeforeUnmount, provide, shallowRef, useAttrs, useId, watch } from 'vue';
import { createPresence, type PresenceState } from '@cocokits/cdk/presence';
import { focusedElement, moveFocusInFrame } from '@cocokits/cdk/focus';
import {
  collapsibleAnatomy,
  getCollapsibleProps,
  transitionCollapsible,
  type CollapsibleEvent,
  type CollapsibleState,
} from '@cocokits/machines/collapsible';
import { containsDeep, sortByDomOrder } from '@cocokits/utils';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { useDefaultModel } from '../internal/use-default-model';
import { COLLAPSIBLE_KEY } from './collapsible.context';
import type { CollapsibleRootEmits, CollapsibleRootProps } from './collapsible.types';

defineOptions({ name: 'CckCollapsibleRoot', inheritAttrs: false });

const props = withDefaults(defineProps<CollapsibleRootProps>(), {
  open: undefined,
  defaultOpen: false,
  disabled: false,
  as: 'div',
  asChild: false,
});
defineEmits<CollapsibleRootEmits>();
defineSlots<{
  /**
   * The parts of the collapsible: a trigger and the content. The slot gives you the open state. When not set, the
   * collapsible has no parts.
   *
   * @example
   * <CollapsibleRoot #default="{ open }">
   *   <CollapsibleTrigger>{{ open ? 'Hide' : 'Show' }} details</CollapsibleTrigger>
   *   <CollapsibleContent>Orders leave in two days.</CollapsibleContent>
   * </CollapsibleRoot>
   */
  default?(props: {
    /**
     * Whether the content is open.
     *
     * @cckSemantic none
     * @cckParity Slot prop: the state of the root.
     */
    open: boolean;
  }): unknown;
}>();

const attrs = useAttrs();
const themeAttrs = useThemeAttrs(collapsibleAnatomy);
const id = useId();
const model = useDefaultModel(props, 'open', props.defaultOpen);
const open = computed(() => model.value === true);
const content = shallowRef<HTMLElement | null>(null);
const triggers = new Set<() => HTMLElement | null>();
// The exit animation keeps the content shown after the state has closed. It starts when the closed state is rendered.
const presenceState = shallowRef<PresenceState>('unmounted');
const shown = computed(() => open.value || presenceState.value !== 'unmounted');
const presence = createPresence({
  getElement: () => content.value,
  onStateChange: (next) => {
    presenceState.value = next;
  },
});

const state = computed<CollapsibleState>(() => ({
  id,
  open: open.value,
  disabled: props.disabled,
  contentPresent: shown.value,
}));
const parts = computed(() => getCollapsibleProps(state.value, dispatch));

/** The first trigger in document order that is outside the content and enabled, or `null`. */
function enabledTrigger(): HTMLElement | null {
  if (props.disabled) return null;
  const elements = [...triggers].flatMap((get) => {
    const element = get();
    return element && !(content.value && containsDeep(content.value, element)) ? [element] : [];
  });
  if (elements.length === 0) return null;
  const [first] = sortByDomOrder(elements);
  const disabled = first.hasAttribute('disabled') || first.getAttribute('aria-disabled') === 'true';
  return disabled ? null : first;
}

/** The facts the machine cannot read, taken from the DOM when an event is sent. */
function facts(): CollapsibleState {
  const active = typeof document === 'undefined' ? null : focusedElement(document, [content.value]);
  return {
    ...state.value,
    focusInContent: active !== null && content.value !== null && containsDeep(content.value, active),
    enabledTriggerOutside: enabledTrigger() !== null,
  };
}

function dispatch(event: CollapsibleEvent): void {
  const result = transitionCollapsible(facts(), event);
  // A click that asked for `notify` changes the state; `update:open` is emitted by the model write.
  if (result.effects.includes('notify')) model.value = result.open;
}

// A change of the state, from a click or a bound value, moves focus out of closing content before it is hidden.
// The watcher runs before the render, so the DOM still shows the content.
watch(
  open,
  (next, previous) => {
    const result = transitionCollapsible({ ...facts(), open: previous }, { type: 'OPEN.SET', open: next });
    if (result.effects.includes('focusTrigger')) moveFocusInFrame(enabledTrigger());
  },
  { flush: 'pre' },
);

onBeforeUnmount(() => {
  presence.destroy();
});

provide(COLLAPSIBLE_KEY, {
  state,
  open,
  shown,
  parts,
  dispatch,
  content,
  presence,
  registerTrigger: (element) => {
    triggers.add(element);
    return () => {
      triggers.delete(element);
    };
  },
});

const bound = computed(() => mergeProps(themeAttrs.value.root, attrs, { ...parts.value.root }));
</script>

<template>
  <Primitive v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="['data-state', 'data-disabled']">
    <slot :open="open" />
  </Primitive>
</template>
