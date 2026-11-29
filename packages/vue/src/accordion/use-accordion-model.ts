import type { ModelRef } from 'vue';
import { useDefaultModel } from '../internal/use-default-model';
import type { AccordionRootProps, AccordionType, AccordionValueOf } from './accordion.types';

/**
 * The open value of an accordion of type `K`, read and written as the value of any type: the machine does not know
 * `K`, which only types the public props, the event and the slot.
 *
 * @internal
 * @param props - The props of the root.
 * @returns The model of `modelValue`, which starts as `defaultValue`.
 */
export function useAccordionModel<K extends AccordionType>(
  props: Readonly<AccordionRootProps<K>>,
): ModelRef<AccordionValueOf | undefined> {
  return useDefaultModel<AccordionRootProps, 'modelValue'>(props, 'modelValue', props.defaultValue);
}

/**
 * Emits `update:modelValue` with a value the root computed from its state, which the event type of `K` cannot follow.
 *
 * @internal
 * @param emit - The `emit` of the root.
 * @param value - The new value.
 */
export function emitAccordionValue(
  emit: (event: 'update:modelValue', value: never) => void,
  value: string | string[] | undefined,
): void {
  (emit as (event: 'update:modelValue', value: string | string[] | undefined) => void)('update:modelValue', value);
}
