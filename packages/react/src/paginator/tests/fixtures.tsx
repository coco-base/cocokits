import type { ReactElement } from 'react';
import { vi } from 'vitest';
import { Paginator, type PaginatorRootProps } from '../index';

/** The default layout in one order: page size, range label, controls with first to last. */
export function Full(props: PaginatorRootProps & { readonly links?: boolean }): ReactElement {
  const { links = true, ...root } = props;
  return (
    <Paginator.Root {...root}>
      <Paginator.PageSizeLabel />
      <Paginator.PageSize />
      <Paginator.RangeLabel />
      <Paginator.Controls>
        <Paginator.First />
        <Paginator.Previous />
        {links ? <Paginator.List /> : null}
        <Paginator.Next />
        <Paginator.Last />
      </Paginator.Controls>
    </Paginator.Root>
  );
}

/** The paginator with the options of the usual Table footer: 237 items, sizes 10, 25 and 50. */
export function Example(props: PaginatorRootProps = {}): ReactElement {
  return <Full length={237} pageSizeOptions={[10, 25, 50]} defaultPageSize={10} {...props} />;
}

/**
 * jsdom has no top layer and no `scrollIntoView`: emulate `:modal`, `showPopover` (the portal host of the Select)
 * and `scrollIntoView`. Call it in `beforeEach`; `vi.restoreAllMocks()` in `afterEach` undoes the spy.
 */
export function stubTopLayer(): void {
  const matches = Reflect.get(Element.prototype, 'matches') as (this: Element, selector: string) => boolean;
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
    if (selector === ':modal') return this.localName === 'dialog' && this.hasAttribute('data-modal');
    return matches.call(this, selector);
  });
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    this.style.display = 'block';
  };
  Element.prototype.scrollIntoView = vi.fn();
}
