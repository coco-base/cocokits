<script setup lang="ts">
import {
  computed,
  h,
  inject,
  mergeProps,
  nextTick,
  onBeforeUnmount,
  shallowRef,
  useAttrs,
  useId,
  useSlots,
  useTemplateRef,
  watch,
  watchPostEffect,
  type ComponentPublicInstance,
  type VNode,
} from 'vue';
import {
  chipAnatomy,
  getChipFocusAfterRemove,
  getChipPlace,
  getChipProps,
  type ChipPlace,
} from '@cocokits/machines/chip';
import { moveFocusInFrame } from '@cocokits/cdk/focus';
import { Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { CHIP_LIST_LINK_KEY } from '../internal/chip-in-list';
import { Nodes } from '../internal/own-content';
import { useDefaultModel } from '../internal/use-default-model';
import { omit } from '../internal/record';
import { rootElementOf } from '../internal/root-element';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { useChipConfig } from './chip.config';
import type { ChipEmits, ChipProps } from './chip.types';

defineOptions({ name: 'CckChip', inheritAttrs: false });

// A Boolean prop that is absent would be `false`; the machine reads `undefined` as `false` too.
const props = withDefaults(defineProps<ChipProps>(), {
  id: undefined,
  removable: undefined,
  disabled: undefined,
  selected: undefined,
  defaultSelected: undefined,
  removeLabel: undefined,
  labels: undefined,
  as: 'div',
  asChild: false,
});
const emit = defineEmits<ChipEmits>();

defineSlots<{
  /**
   * The text of the chip. It sits in the content wrapper, which names the remove button. When not set, the chip is
   * empty.
   *
   * @example
   * <Chip removable @remove="remove('Pizza')">Pizza</Chip>
   */
  default?(): unknown;
}>();

const slots: { default?: () => VNode[] } = useSlots();
const attrs = useAttrs();
const generatedId = useId();
const themeAttrs = useThemeAttrs(chipAnatomy);
const removeIcon = usePartIcon(chipAnatomy.block, 'remove');
const checkIcon = usePartIcon(chipAnatomy.block, 'check');
// `undefined` is a plain chip; `true` or `false` is a selectable one.
const own = useDefaultModel(props, 'selected', props.defaultSelected);
const config = useChipConfig(() => ({ labels: props.labels }));
// A chip in a Chip List (written or drawn by it) reports to the list, and the list disables it with itself.
const link = inject(CHIP_LIST_LINK_KEY, undefined);
const disabled = computed(() => props.disabled === true || link?.disabled() === true);
// The list owns the selected state of its chips. The parent can answer a press with a list that does not have the
// change: the `selected` prop then stays the same, so the chip reads the state from the list, by its place in the DOM.
const listed = shallowRef<boolean | undefined>(undefined);
if (link) {
  watchPostEffect(() => {
    const element = rootElementOf(root.value);
    listed.value = element ? link.getSelected(element as HTMLElement) : undefined;
  });
}
const selected = computed(() => (own.value === undefined ? undefined : (listed.value ?? own.value)));
const parts = computed(() =>
  getChipProps({
    id: props.id ?? generatedId,
    removable: props.removable,
    disabled: disabled.value,
    selected: selected.value,
    removeLabel: props.removeLabel,
    removeText: config.value.labels?.remove,
  }),
);

const root = useTemplateRef<ComponentPublicInstance>('root');

// A chip in a Chip List tracks nothing: the list moves the focus. A standalone chip keeps where it sat while
// focus is inside it, because removing a focused node fires no reliable `focusout`.
const inList = link !== undefined;
let focusInside = false;
let place: ChipPlace | undefined;

function recordPlace(): void {
  const element = rootElementOf(root.value);
  if (element) place = getChipPlace(element);
}

function onFocusin(): void {
  focusInside = true;
  recordPlace();
}

function onFocusout(event: FocusEvent): void {
  const element = rootElementOf(root.value);
  if (event.relatedTarget instanceof Node) {
    if (!element?.contains(event.relatedTarget)) focusInside = false;
    return;
  }
  // Focus went nowhere: the chip is still in the page and holds no focus, or it is leaving with it.
  queueMicrotask(() => {
    if (element?.isConnected === true && !element.contains(element.ownerDocument.activeElement)) focusInside = false;
  });
}

// The chip leaves while focus is in it: once the update has removed it, focus goes to the target next to its place.
onBeforeUnmount(() => {
  const element = rootElementOf(root.value);
  if (element) link?.takeFocus(element);
  if (inList || !focusInside || !place) return;
  const left = place;
  focusInside = false;
  void nextTick(() => {
    moveFocusInFrame(getChipFocusAfterRemove(left));
  });
});

// In a list, before the render that takes the focused remove button away from a chip that was disabled.
watch(
  () => parts.value.remove === null,
  (isGone) => {
    const button = rootElementOf(root.value)?.querySelector(`:scope > .${chipAnatomy.classes.remove}`);
    if (isGone && button) link?.takeFocus(button);
  },
);

/** The attrs are not reactive, so the template reads them through a function. The machine's facts win. */
const rootBound = (): Record<string, unknown> =>
  mergeProps(
    omit(attrs, 'class', 'id', 'data-disabled'),
    themeAttrs.value.root,
    omit(parts.value.root, 'class'),
    inList ? {} : { onFocusin, onFocusout },
    { class: [parts.value.root.class, attrs.class] },
  );

/** The remove button, a native button; a disabled chip never gets here, but the guard keeps the promise. */
function onRemove(): void {
  recordPlace();
  if (!disabled.value) emit('remove');
  const element = rootElementOf(root.value);
  if (element) link?.remove(element as HTMLElement);
}

/** A press on the toggle of a selectable chip flips `selected`. */
function onToggle(): void {
  if (disabled.value || selected.value === undefined) return;
  const next = !selected.value;
  if (listed.value === undefined) own.value = next;
  else emit('update:selected', next);
  const element = rootElementOf(root.value);
  if (element) link?.select(element as HTMLElement, next);
}

/** The check, the text wrapper (a toggle button on a selectable chip) and the remove button, written once for both renderings. */
function tree(content: VNode[] = []): VNode[] {
  const { contentWrapper, check, remove } = parts.value;
  return [
    ...(check ? [h('span', { ...themeAttrs.value.check, ...check }, [h(SvgIcon, { iconName: checkIcon.value })])] : []),
    contentWrapper.type === 'button'
      ? h('button', { ...themeAttrs.value.contentWrapper, ...contentWrapper, onClick: onToggle }, content)
      : h('span', { ...themeAttrs.value.contentWrapper, ...contentWrapper }, content),
    ...(remove
      ? [
          h('button', { ...themeAttrs.value.remove, ...remove, onClick: onRemove }, [
            h(SvgIcon, { iconName: removeIcon.value }),
          ]),
        ]
      : []),
  ];
}

defineExpose({
  /**
   * The DOM element of the root: the `<div>`, or the element of the `as` component or the `asChild` child. It is
   * `null` before mount.
   *
   * @example
   * <Chip ref="chip">Pizza</Chip>
   * <!-- In the script: const chip = useTemplateRef('chip'); then chip.value?.element is the root. -->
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
  <Primitive
    ref="root"
    v-bind="rootBound()"
    :as="as"
    :as-child="asChild || as === 'template'"
    :priority-attrs="Object.keys(omit(parts.root, 'class'))"
    :as-child-content="tree"
  >
    <slot v-if="asChild || as === 'template'" />
    <Nodes v-else :nodes="tree(slots.default?.() ?? [])" />
  </Primitive>
</template>
