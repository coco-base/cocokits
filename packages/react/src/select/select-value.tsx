'use client';

import type { ReactElement, ReactNode } from 'react';
import { toReactProps } from '@cocokits/react-core';
import { renderElement } from '../internal/render-element';
import { useSelectContext } from './select-context';
import type { SelectRenderProps, SelectValueComponent, SelectValueProps } from './select.types';
import { usePartProps } from '../internal/use-part-props';

function SelectValueImpl<V = unknown>({
  placeholder = '',
  children,
  render,
  ref,
  ...rest
}: SelectValueProps<V>): ReactElement {
  const context = useSelectContext<unknown>('Select.Value');
  const { empty, theme, parts } = context;
  const part = empty ? 'placeholder' : 'value';
  const props = usePartProps<SelectRenderProps>({
    ours: { ...theme[part], ...toReactProps(parts[part]) },
    rest,
    reserved: [],
    ref,
    render,
  });
  let content: ReactNode;
  if (empty) content = placeholder;
  else if (typeof children === 'function') content = children(context.selectedValue as V);
  else content = children ?? context.valueText;
  const value = renderElement<SelectRenderProps, undefined>(render, 'span', { ...props, children: content }, undefined);
  const { count } = parts;
  if (count === null) return value;
  return (
    <>
      {value}
      <span {...theme.count} {...toReactProps({ class: count.class })}>
        {count.text}
      </span>
    </>
  );
}

/**
 * The text that the trigger shows. It renders a `<span>` with the placeholder while nothing is selected, and with the label of the first selected value otherwise. It also renders the count of the other selected values, a `<span>` with `+N`, after the value, while two or more values are selected.
 *
 * The labels come from the `items` of the Root, then `itemToStringLabel`, then the text of the selected item, then the value as text. Give it children to show something else. Native `span` props pass through.
 *
 * @remarks
 * The item text is known after mount.
 * The server render uses the other sources.
 *
 * @example
 * <Select.Value placeholder="Choose a dish" />
 * @typeParam V - The type of the value that the children function receives.
 * @cckPart value
 * @cckPart placeholder
 * @param props - The Value props.
 * @returns The rendered value.
 */
export const SelectValue: SelectValueComponent = Object.assign(SelectValueImpl, {
  displayName: 'Select.Value',
});
