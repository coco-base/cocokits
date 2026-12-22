'use client';

import { useContext, type ReactElement } from 'react';
import { toReactProps } from '@cocokits/react-core';
import { renderElement } from '../internal/render-element';
import { SelectItemContext, useSelectContext } from './select-context';
import type { SelectPart, SelectRenderProps } from './select.types';
import type { SelectItemTextProps } from './select-parts.types';
import { usePartProps } from '../internal/use-part-props';

function SelectItemTextImpl({ render, ref, ...rest }: SelectItemTextProps): ReactElement {
  const context = useSelectContext<unknown>('Select.ItemText');
  const item = useContext(SelectItemContext);
  if (item === null) throw new Error('CocoKits: <Select.ItemText> must be placed within <Select.Item>.');
  // The item reads the text of this element when a key is pressed; the element is not a label the Root renders.
  const props = usePartProps<SelectRenderProps>({
    ours: { ...context.theme.optionContent, ...toReactProps(context.parts.optionContent) },
    rest,
    reserved: [],
    ref,
    render,
    internalRef: item.setTextElement,
  });
  return renderElement<SelectRenderProps, undefined>(render, 'span', props, undefined);
}

/**
 * The text of an item. It renders a `<span>`. Type-to-search matches its text, unless the item has a `textValue`.
 *
 * @example
 * <Select.ItemText>Cake</Select.ItemText>
 * @cckPart optionContent
 * @param props - The ItemText props.
 * @returns The rendered text.
 */
export const SelectItemText: SelectPart<SelectItemTextProps> = Object.assign(SelectItemTextImpl, {
  displayName: 'Select.ItemText',
});
