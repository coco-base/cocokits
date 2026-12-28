'use client';

import { isValidElement, useContext, useEffect, useRef, type MouseEvent, type ReactElement, type Ref } from 'react';
import {
  getTableExpandTriggerProps,
  resolveTableRow,
  tableAnatomy,
  tableMessages,
  type TableRowInput,
} from '@cocokits/machines/table';
import { toReactProps, useThemeAttrs } from '@cocokits/react-core';
import { isDevelopment } from '../internal/dev';
import { mergeProps, withoutEmptyName, withoutReserved } from '../internal/merge-props';
import { renderElement } from '../internal/render-element';
import { useMergedRef } from '../internal/use-merged-ref';
import { usePartIcon } from '../internal/use-part-icon';
import { SvgIcon } from '../svg-icon';
import { TableRowContext, useTableContext } from './table-context';
import type { TableExpandTriggerProps, TableExpandTriggerState, TablePart, TableRenderProps } from './table.types';

interface ElementProps {
  readonly ref?: Ref<HTMLElement>;
}

/** The attributes that state the row; a consumer value can never replace them. */
const RESERVED = ['aria-expanded', 'aria-controls', 'data-expanded', 'data-disabled'];

const NO_ROW: TableRowInput = {};

function TableExpandTriggerImpl({
  render,
  ref,
  children,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledby,
  disabled: ownDisabled = false,
  ...rest
}: TableExpandTriggerProps): ReactElement {
  const { state, send } = useTableContext('Table.ExpandTrigger');
  const row = useContext(TableRowContext)?.row ?? NO_ROW;
  const themeAttrs = useThemeAttrs(tableAnatomy).expandTrigger;
  const iconName = usePartIcon(tableAnatomy, 'expandTrigger', children);
  const reported = useRef(false);
  useEffect(() => {
    if (row.value !== undefined || reported.current || !isDevelopment()) return;
    reported.current = true;
    console.error(tableMessages.expandTriggerWithoutValue);
  });

  const trigger = getTableExpandTriggerProps(
    state,
    row,
    { label: ariaLabel, labelledby: ariaLabelledby, disabled: ownDisabled },
    send,
  );
  const { expanded } = resolveTableRow(state, row);
  const elementRef = isValidElement<ElementProps>(render) ? render.props.ref : undefined;
  const mergedRef = useMergedRef<HTMLElement>(ref, elementRef, undefined);
  const ours = {
    ...themeAttrs,
    ...toReactProps(trigger),
    onClick: (event: MouseEvent<HTMLElement>) => {
      trigger.onClick(event.nativeEvent);
    },
    ref: mergedRef,
  };
  const own = withoutEmptyName({ ...withoutReserved(rest, RESERVED), 'aria-labelledby': ariaLabelledby });
  const props = mergeProps(ours, {
    ...own,
    children: iconName === undefined ? children : <SvgIcon iconName={iconName} />,
  }) as unknown as TableRenderProps;
  return renderElement<TableRenderProps, TableExpandTriggerState>(render, 'button', props, {
    expanded,
    disabled: trigger.disabled === true,
  });
}

/**
 * The button in a row that shows or hides its detail row. It renders a `<button type="button">` with
 * `aria-expanded` and `aria-controls`, and the native `disabled` while its row or the trigger itself is
 * disabled. Native button props pass through, and `ref` reaches the element.
 *
 * Its name is your `aria-label`, else `labels.expandTrigger` (`'Toggle details'`), and none when you give an
 * `aria-labelledby`. It does nothing in a row without a `value`.
 *
 * It shows its content, else the icon the theme names in `components.table.icons`, else a default chevron. To render
 * another component, use `render`. It must render a `<button>`.
 *
 * @example
 * <Table.Row value="order-1042">
 *   <Table.Cell><Table.ExpandTrigger /></Table.Cell>
 * </Table.Row>
 * @cckPart expandTrigger
 * @param props - The ExpandTrigger props.
 * @returns The rendered element.
 */
export const TableExpandTrigger: TablePart<TableExpandTriggerProps> = Object.assign(TableExpandTriggerImpl, {
  displayName: 'Table.ExpandTrigger',
});
