<script setup lang="ts" generic="T">
import {
  computed,
  inject,
  mergeProps,
  onBeforeUnmount,
  onMounted,
  provide,
  shallowRef,
  useAttrs,
  useId,
  useTemplateRef,
  watch,
  type ComponentPublicInstance,
} from 'vue';
import { autocompleteAnatomy } from '@cocokits/machines/autocomplete';
import { hasInteractiveContent } from '@cocokits/utils';
import { isDevelopment, Primitive, useThemeAttrs } from '@cocokits/vue-core';
import { toVueListeners } from '../internal/listeners';
import { omit } from '../internal/record';
import { rootElementOf } from '../internal/root-element';
import { AUTOCOMPLETE_GROUP_KEY, AUTOCOMPLETE_ITEM_KEY, useAutocompleteContext } from './autocomplete.context';
import type { AutocompleteItemEmits, AutocompleteItemProps } from './autocomplete-parts.types';

defineOptions({ name: 'CckAutocompleteItem', inheritAttrs: false });

const props = withDefaults(defineProps<AutocompleteItemProps<T>>(), {
  disabled: undefined,
  textValue: undefined,
  id: undefined,
  as: 'div',
  asChild: false,
});
const emit = defineEmits<AutocompleteItemEmits<T>>();
defineSlots<{
  /**
   * The content of the option: an `AutocompleteItemIndicator` and an `AutocompleteItemText`. It must not be interactive.
   * When not set, the option shows no text.
   *
   * @example
   * <AutocompleteItem value="Apple">
   *   <AutocompleteItemIndicator />
   *   <AutocompleteItemText>Apple</AutocompleteItemText>
   * </AutocompleteItem>
   */
  default?(): unknown;
}>();

const ctx = useAutocompleteContext<T>('AutocompleteItem');
const group = inject(AUTOCOMPLETE_GROUP_KEY, undefined);
const themeAttrs = useThemeAttrs(autocompleteAnatomy);
const attrs = useAttrs();
const key = useId();
const root = useTemplateRef<ComponentPublicInstance>('root');
const element = computed(() => rootElementOf(root.value) as HTMLElement | null);
const textElement = shallowRef<HTMLElement | null>(null);
// The text of the option changes without this component rendering: the text part tells it.
const textRevision = shallowRef(0);
const isDisabled = computed(
  () => group?.disabled.value === true || (props.disabled ?? ctx.optionDisabled(props.value) ?? false),
);
const descriptions = shallowRef(0);
const hasDescription = computed(() => descriptions.value > 0);
// The text the filter matches: the `textValue`, else the text of the `AutocompleteItemText`.
const textOf = (): string | undefined => props.textValue ?? textElement.value?.textContent ?? undefined;
let lastText: string | undefined;
const machine = computed(() => {
  Reflect.get(textRevision, 'value'); // tracked: a new text of the option filters again
  return ctx.parts.value.option({
    key,
    value: props.value,
    disabled: isDisabled.value,
    id: props.id,
    text: textOf(),
    hasDescription: hasDescription.value,
  });
});

provide(AUTOCOMPLETE_ITEM_KEY, {
  key,
  itemId: () => props.id,
  describe: () => {
    descriptions.value += 1;
    return () => {
      descriptions.value -= 1;
    };
  },
  setTextElement: (next: HTMLElement | null) => {
    textElement.value = next;
  },
  textChanged: () => {
    const next = textOf();
    if (next === lastText) return;
    lastText = next;
    textRevision.value += 1;
  },
  selected: computed(() => machine.value['aria-selected'] === 'true'),
});

// The machine's attributes are reserved: they replace the same attribute of the author. A consumer listener runs
// first (`mergeProps` chains it before ours); the machine skips a click that was prevented.
const bound = computed(() =>
  mergeProps(
    themeAttrs.value.option,
    omit(attrs, 'role', 'aria-selected', 'aria-disabled', 'data-selected', 'data-highlighted', 'data-disabled'),
    omit(toVueListeners(machine.value), 'class'),
    { class: [machine.value.class, attrs.class] },
  ),
);
// The machine's attributes win over an `asChild` child's own props.
const priorityAttrs = computed(() => Object.keys(omit(machine.value, 'class')));

/** The user chose this option: it tells the author, who cannot stop the choice. */
function chosen(original: Event): void {
  emit('select', new CustomEvent('select', { detail: { originalEvent: original, value: props.value } }));
}

// Registers once per key (again when the element or a fact changes). The value and the text are read live, so an
// inline object value (new on every render) needs no registry update. The Root keeps the options in document order.
let unregister: (() => void) | undefined;
function register(): void {
  if (!element.value) return;
  unregister = ctx.registerItem({
    key,
    element: element.value,
    get value() {
      return props.value;
    },
    disabled: isDisabled.value,
    get id() {
      return props.id;
    },
    hasDescription: hasDescription.value,
    groupKey: group?.key,
    get text() {
      return textOf();
    },
    chosen,
  });
}
onMounted(() => {
  register();
  if (isDevelopment() && element.value && hasInteractiveContent(element.value)) {
    console.warn(
      'CocoKits: an <AutocompleteItem> holds a focusable or interactive element. An option is not interactive: use plain text and markup.',
    );
  }
});
watch([isDisabled, element, () => props.id, hasDescription], register, { flush: 'post' });
onBeforeUnmount(() => {
  unregister?.();
});
</script>

<template>
  <Primitive ref="root" v-bind="bound" :as="as" :as-child="asChild" :priority-attrs="priorityAttrs">
    <slot />
  </Primitive>
</template>
