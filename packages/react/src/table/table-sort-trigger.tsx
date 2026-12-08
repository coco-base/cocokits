'use client';

import {
  cloneElement,
  isValidElement,
  useContext,
  useEffect,
  useRef,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';
import {
  getTableSortIndicatorProps,
  getTableSortTriggerProps,
  tableAnatomy,
  tableMessages,
} from '@cocokits/machines/table';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { isDevelopment } from '../internal/dev';
import { mergeProps, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { TableHeaderCellContext, useTableContext } from './table-context';
import type { TablePart, TableRenderProps, TableSortTriggerProps, TableSortTriggerState } from './table.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

/** The attributes that state the sort; a consumer value can never replace them. */
const RESERVED = ['data-sort-direction'];

function TableSortTriggerImpl({
  disabled = false,
  render,
  ref,
  children,
  ...rest
}: TableSortTriggerProps): ReactElement {
  const { state, send } = useTableContext('Table.SortTrigger');
  const column = useContext(TableHeaderCellContext)?.column;
  const allThemeAttrs = useThemeAttrs(tableAnatomy);
  const indicatorIconName = usePartIcon(tableAnatomy, 'sortIndicator');
  const reported = useRef(false);
  useEffect(() => {
    if (column !== undefined || reported.current || !isDevelopment()) return;
    reported.current = true;
    console.error(tableMessages.sortTriggerWithoutColumn);
  }, [column]);

  const trigger = getTableSortTriggerProps(state, column, disabled, send);
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  const ours = {
    ...allThemeAttrs.sortTrigger,
    ...toReactProps(trigger),
    disabled: disabled ? true : undefined,
    onClick: (event: MouseEvent<HTMLElement>) => {
      trigger.onClick(event.nativeEvent);
    },
    ref: mergedRef,
  };
  const props = mergeProps(ours, { ...withoutReserved(rest, RESERVED), children }) as unknown as TableRenderProps;
  const element = renderElement<TableRenderProps, TableSortTriggerState>(render, 'button', props, {
    direction: state.sort?.column === column ? state.sort?.direction : undefined,
    disabled,
  });
  // The indicator is the last child of the trigger, whatever element renders it.
  const indicator = (
    <span {...allThemeAttrs.sortIndicator} {...toReactProps(getTableSortIndicatorProps(state, column))}>
      {indicatorIconName !== undefined && <SvgIcon iconName={indicatorIconName} />}
    </span>
  );
  return cloneElement(element, undefined, (element.props as { children?: ReactNode }).children, indicator);
}

/**
 * The button in a header cell that sorts its column. It renders a `<button type="button">`; its text is the header
 * text and it ends with the sort indicator.
 *
 * A click gives `onSortChange` of the root the next sort value of the column of its `Table.HeaderCell`. Native
 * button props pass through, and `ref` reaches the element.
 *
 * It does nothing outside a header cell with a `column`, and with the native `disabled` attribute.
 *
 * To render another component, use `render`. It must render a `<button>`.
 *
 * The last child of the trigger is the indicator, a `<span aria-hidden="true">` that holds an icon drawn with
 * `SvgIcon`. It is the icon the theme names in `components.table.icons`, else the default `chevron-down`.
 *
 * @example
 * <Table.HeaderCell column="total">
 *   <Table.SortTrigger>Total</Table.SortTrigger>
 * </Table.HeaderCell>
 * @cckPart sortTrigger
 * @param props - The SortTrigger props.
 * @returns The rendered element.
 */
export const TableSortTrigger: TablePart<TableSortTriggerProps> = Object.assign(TableSortTriggerImpl, {
  displayName: 'Table.SortTrigger',
});
