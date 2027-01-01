'use client';

import type { ReactElement } from 'react';
import { toReactProps } from '@cocokits/react-core';
import { OwnedStateContext } from '../internal/owned-state';
import { renderElement } from '../internal/render-element';
import { Select } from '../select';
import { usePaginatorContext } from './paginator-context';
import { usePaginatorPartProps } from './use-paginator-part';
import type { PaginatorPageSizeProps, PaginatorPart, PaginatorRenderProps } from './paginator.types';

function PaginatorPageSizeImpl({ render, ref, ...rest }: PaginatorPageSizeProps): ReactElement {
  const { parts, theme, labels, pageSize, pageSizeOptions, format, disabled, pickPageSize } =
    usePaginatorContext('Paginator.PageSize');
  const items = pageSizeOptions.map((value) => ({ value, label: format(value) }));
  const content =
    pageSizeOptions.length < 2 ? (
      format(pageSize)
    ) : (
      <OwnedStateContext value>
        <Select.Root
          value={pageSize}
          items={items}
          disabled={disabled}
          onValueChange={(value, details) => {
            // The size is no form value: a form reset leaves it as it is.
            if (details.reason === 'form-reset') details.cancel();
            else if (value !== null) pickPageSize(value, details.event);
          }}
        >
          <Select.Trigger aria-label={labels.pageSize}>
            <Select.Value />
            <Select.Icon />
          </Select.Trigger>
          <Select.Content>
            {items.map((item) => (
              <Select.Item key={item.value} value={item.value}>
                <Select.ItemText>{item.label}</Select.ItemText>
              </Select.Item>
            ))}
          </Select.Content>
        </Select.Root>
      </OwnedStateContext>
    );
  const props = usePaginatorPartProps({
    ours: { ...theme.pageSize, ...toReactProps(parts.pageSize), children: content },
    rest,
    reserved: [],
    ref,
    render,
  });
  return renderElement<PaginatorRenderProps, undefined>(render, 'div', props, undefined);
}

/**
 * The page-size control. It renders a `<div>` that holds the Select that picks the page size, named by
 * `labels.pageSize`. With fewer than two sizes to pick from, it holds the size as plain text.
 *
 * @remarks
 * The sizes are `pageSizeOptions` with the current size added, sorted, and written in the locale of the app. The
 * part takes no children. When the user picks a size, `onPageSizeChange` runs, then `onPageIndexChange` when the
 * page moved with it.
 *
 * @example
 * <Paginator.PageSize />
 * @cckPart pageSize
 * @param props - The PageSize props.
 * @returns The rendered div.
 */
export const PaginatorPageSize: PaginatorPart<PaginatorPageSizeProps> = Object.assign(PaginatorPageSizeImpl, {
  displayName: 'Paginator.PageSize',
});
