'use client';

import type { ReactElement } from 'react';
import type { NumberFieldIncrementProps, NumberFieldPart } from './number-field.types';
import { useNumberFieldStepper } from './use-number-field-stepper';

function NumberFieldIncrementImpl(props: NumberFieldIncrementProps): ReactElement {
  return useNumberFieldStepper('increment', 'NumberField.Increment', props);
}

/**
 * The button that adds `step` to the number. It renders a `<button type="button">` that is not in the tab order and is named by
 * `labels.increment`. It draws an icon: your content, else the icon the theme names in `components.number-field.icons`,
 * else `plus`.
 *
 * A press steps once. A held press repeats after 400 ms, every 60 ms. A mouse press leaves the focus in the input.
 *
 * The button is disabled while the field is disabled or read-only, the number is at `max`, or you set `disabled`.
 *
 * @example
 * <NumberField.Increment />
 * @cckPart increment
 * @param props - The NumberField.Increment props.
 * @returns The rendered button.
 */
export const NumberFieldIncrement: NumberFieldPart<NumberFieldIncrementProps> = Object.assign(
  NumberFieldIncrementImpl,
  {
    displayName: 'NumberField.Increment',
  },
);
