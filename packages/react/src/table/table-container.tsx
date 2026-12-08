'use client';

import { isValidElement, type ReactElement, type Ref } from 'react';
import { getTablePartProps, tableAnatomy } from '@cocokits/machines/table';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { mergeProps } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import type { TableContainerProps, TableContainerState, TablePart, TableRenderProps } from './table.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

const NO_STATE: TableContainerState = {};

function TableContainerImpl({ render, ref, children, ...rest }: TableContainerProps): ReactElement {
  const themeAttrs = useThemeAttrs(tableAnatomy).container;
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  const ours = { ...themeAttrs, ...toReactProps(getTablePartProps('container')), ref: mergedRef };
  const props = mergeProps(ours, { ...rest, children }) as unknown as TableRenderProps;
  return renderElement<TableRenderProps, TableContainerState>(render, 'div', props, NO_STATE);
}

/**
 * The optional box around a `Table.Root`. It renders a `<div>`. A theme draws the border and the scroll area on it.
 *
 * Native `div` props pass through, and `ref` reaches the element. To make a box that scrolls reachable by keyboard, give it `tabIndex={0}`, `role="region"` and a name.
 *
 * @example
 * <Table.Container>
 *   <Table.Root aria-label="Orders">...</Table.Root>
 * </Table.Container>
 * @cckPart container
 * @param props - The Container props.
 * @returns The rendered element.
 */
export const TableContainer: TablePart<TableContainerProps> = Object.assign(TableContainerImpl, {
  displayName: 'Table.Container',
});
