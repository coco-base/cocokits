'use client';

import type { ReactElement } from 'react';
import { toReactProps } from '@cocokits/react-core';
import { renderElement } from '../internal/render-element';
import { useSelectContext, useSelectGroup } from './select-context';
import type { SelectPart, SelectRenderProps } from './select.types';
import type { SelectLabelProps } from './select-parts.types';
import { usePartProps } from '../internal/use-part-props';

/** The attributes the machine owns; a consumer value can never replace them. */
const RESERVED = ['id'];

function SelectLabelImpl({ render, ref, ...rest }: SelectLabelProps): ReactElement {
  const context = useSelectContext<unknown>('Select.Label');
  const group = useSelectGroup('Select.Label');
  const props = usePartProps<SelectRenderProps>({
    ours: { ...context.theme.optionGroupLabel, ...toReactProps(context.parts.optionGroupLabel(group)) },
    rest,
    reserved: RESERVED,
    ref,
    render,
  });
  return renderElement<SelectRenderProps, undefined>(render, 'div', props, undefined);
}

/**
 * The label of a group. It renders a `<div>` that the group refers to with `aria-labelledby`. Its content is text or markup, and no control.
 *
 * @example
 * <Select.Label>Desserts</Select.Label>
 * @cckPart optionGroupLabel
 * @param props - The Label props.
 * @returns The rendered label.
 */
export const SelectLabel: SelectPart<SelectLabelProps> = Object.assign(SelectLabelImpl, {
  displayName: 'Select.Label',
});
