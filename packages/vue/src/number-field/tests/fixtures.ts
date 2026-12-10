import { screen } from '@testing-library/vue';
import { h, ref, type Ref, type VNode } from 'vue';
import { FieldError } from '../../field-error';
import { FormField } from '../../form-field';
import { Hint } from '../../hint';
import { Label } from '../../label';
import { NumberFieldDecrement, NumberFieldIncrement, NumberFieldInput, NumberFieldRoot } from '../index';

/** Resolves after the next task, where the cdk reports a reset. */
export const nextTask = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

/** The visible input. */
export const input = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('spinbutton');

/** The root group. */
export const root = (): HTMLElement => {
  const element = document.querySelector<HTMLElement>('.cck-number-field');
  if (!element) throw new Error('No Number field rendered.');
  return element;
};

/** The two buttons, or `null`. */
export const increment = (): HTMLButtonElement | null => document.querySelector('.cck-number-field__increment');
export const decrement = (): HTMLButtonElement | null => document.querySelector('.cck-number-field__decrement');

/** The hidden form inputs. */
export const hiddenInputs = (): HTMLInputElement[] => [
  ...document.querySelectorAll<HTMLInputElement>('input[aria-hidden="true"]'),
];

/** A field with the input and both buttons; `props` go on the root, `inputProps` on the input. */
export function numberField(props: Record<string, unknown> = {}, inputProps: Record<string, unknown> = {}): VNode {
  return h(NumberFieldRoot, props, () => [
    h(NumberFieldDecrement),
    h(NumberFieldInput, { 'aria-label': 'Quantity', ...inputProps }),
    h(NumberFieldIncrement),
  ]);
}

/** A v-model parent that accepts every change. */
export function bound(initial: number | null): { value: Ref<number | null>; props: () => Record<string, unknown> } {
  const value = ref(initial);
  return {
    value,
    props: () => ({
      modelValue: value.value,
      'onUpdate:modelValue': (next: number | null) => {
        value.value = next;
      },
    }),
  };
}

/** A field with a label, a hint and an error; `fieldProps` go on the FormField, `props` on the root. */
export function inField(fieldProps: Record<string, unknown> = {}, props: Record<string, unknown> = {}): VNode {
  return h(
    FormField,
    { id: 'f', 'data-testid': 'field', ...fieldProps },
    {
      label: () => h(Label, null, () => 'Quantity'),
      default: () =>
        h(NumberFieldRoot, props, () => [h(NumberFieldDecrement), h(NumberFieldInput), h(NumberFieldIncrement)]),
      hint: () => h(Hint, null, () => 'From 1 to 10.'),
      error: () => h(FieldError, null, () => 'Too many.'),
    },
  );
}
