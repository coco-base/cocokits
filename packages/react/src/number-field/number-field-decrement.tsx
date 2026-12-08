'use client';

import type { ReactElement } from 'react';
import type { NumberFieldDecrementProps, NumberFieldPart } from './number-field.types';
import { useNumberFieldStepper } from './use-number-field-stepper';

function NumberFieldDecrementImpl(props: NumberFieldDecrementProps): ReactElement {
  return useNumberFieldStepper('decrement', 'NumberField.Decrement', props);
}

/**
 * The button that subtracts `step` from the number. It renders a `<button type="button">` that is not in the tab order and is named by
 * `labels.decrement`. It draws an icon: your content, else the icon the theme names in `components.number-field.icons`,
 * else `minus`.
 *
 * A press steps once. A held press repeats after 400 ms, every 60 ms. A mouse press leaves the focus in the input.
 *
 * The button is disabled while the field is disabled or read-only, the number is at `min`, or you set `disabled`.
 *
 * @example
 * <NumberField.Decrement />
 * @cckPart decrement
 * @param props - The NumberField.Decrement props.
 * @returns The rendered button.
 */
export const NumberFieldDecrement: NumberFieldPart<NumberFieldDecrementProps> = Object.assign(
  NumberFieldDecrementImpl,
  {
    displayName: 'NumberField.Decrement',
  },
);
