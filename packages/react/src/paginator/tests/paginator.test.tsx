// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState, type ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { paginatorMeta } from '@cocokits/machines/paginator';
import { Paginator, PaginatorConfigProvider } from '../index';
import { Example, Full, stubTopLayer } from './fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const button = (name: string): HTMLElement => screen.getByRole('button', { name });
const status = (): string => screen.getByRole('status').textContent;

describe('Paginator structure and ARIA', () => {
  it('renders the parts with their classes, roles and names', () => {
    const { container } = render(<Example defaultPageIndex={2} />);
    const root = container.firstElementChild;
    expect(root?.className).toBe('cck-paginator');
    expect(root?.getAttribute('role')).toBeNull();
    expect(root?.hasAttribute('data-disabled')).toBe(false);
    const nav = screen.getByRole('navigation', { name: 'Pagination' });
    expect(nav.className).toBe('cck-paginator__controls');
    const range = screen.getByRole('status');
    expect(range.className).toBe('cck-paginator__range-label');
    expect(range.getAttribute('aria-live')).toBe('polite');
    expect(range.getAttribute('aria-atomic')).toBe('true');
    expect(range.textContent).toBe('21–30 of 237');
    const label = container.querySelector('.cck-paginator__page-size-label');
    expect(label?.getAttribute('aria-hidden')).toBe('true');
    expect(label?.textContent).toBe('Items per page');
    expect(screen.getByRole('combobox', { name: 'Items per page' })).toBeDefined();
    expect(
      within(nav)
        .getAllByRole('button')
        .map((b) => b.className.split(' ')[0]),
    ).toEqual([
      'cck-paginator__first',
      'cck-paginator__previous',
      'cck-paginator__item',
      'cck-paginator__item',
      'cck-paginator__item',
      'cck-paginator__item',
      'cck-paginator__item',
      'cck-paginator__next',
      'cck-paginator__last',
    ]);
  });

  it('renders every part as the default element the machine names', () => {
    const { container } = render(
      <Full length={237} pageSizeOptions={[10, 25, 50]} defaultPageSize={10} showEdges defaultPageIndex={5} />,
    );
    const local = (selector: string): string | undefined => container.querySelector(selector)?.localName;
    const expected = paginatorMeta.defaultElements;
    if (!expected) throw new Error('The paginator meta names no default elements.');
    expect(container.firstElementChild?.localName).toBe(expected.root);
    expect(local('.cck-paginator__page-size-label')).toBe(expected.pageSizeLabel);
    expect(local('.cck-paginator__page-size')).toBe(expected.pageSize);
    expect(local('.cck-paginator__range-label')).toBe(expected.rangeLabel);
    expect(local('.cck-paginator__controls')).toBe(expected.controls);
    expect(local('.cck-paginator__first')).toBe(expected.first);
    expect(local('.cck-paginator__previous')).toBe(expected.previous);
    expect(local('.cck-paginator__next')).toBe(expected.next);
    expect(local('.cck-paginator__last')).toBe(expected.last);
    expect(local('.cck-paginator__list')).toBe(expected.list);
    expect(local('.cck-paginator__item')).toBe(expected.item);
    expect(local('.cck-paginator__ellipsis')).toBe(expected.ellipsis);
  });

  it('marks only the current item with aria-current and data-current', () => {
    render(<Example defaultPageIndex={2} />);
    const current = document.querySelectorAll('[data-current]');
    expect(current).toHaveLength(1);
    expect(current[0].getAttribute('aria-current')).toBe('page');
    expect(current[0].textContent).toBe('3');
    expect(current[0].getAttribute('aria-label')).toBe('Page 3');
    expect(document.querySelectorAll('[aria-current]')).toHaveLength(1);
  });

  it('draws the default icons and lets children replace the icon, the number and the ellipsis', () => {
    const { container } = render(
      <Paginator.Root length={100} pageSize={10} showEdges defaultPageIndex={5}>
        <Paginator.Controls>
          <Paginator.Previous>Back</Paginator.Previous>
          <Paginator.Next />
          <Paginator.List>
            {({ items }) =>
              items.map((item, index) =>
                item.type === 'page' ? (
                  <Paginator.Item key={index} pageIndex={item.pageIndex}>
                    {`#${String(item.pageIndex + 1)}`}
                  </Paginator.Item>
                ) : (
                  <Paginator.Ellipsis key={index}>--</Paginator.Ellipsis>
                ),
              )
            }
          </Paginator.List>
        </Paginator.Controls>
      </Paginator.Root>,
    );
    expect(button('Previous page').textContent).toBe('Back');
    expect(button('Previous page').querySelector('svg')).toBeNull();
    expect(button('Next page').querySelector('svg')).not.toBeNull();
    expect(button('Page 6').textContent).toBe('#6');
    expect(container.querySelector('.cck-paginator__ellipsis')?.textContent).toBe('--');
  });

  it('types the state the children function of the list gets', () => {
    const read = <Paginator.List>{(state) => state.items.length}</Paginator.List>;
    // @ts-expect-error the state has no field `nope`
    const wrong = <Paginator.List>{(state) => String(state.nope)}</Paginator.List>;
    expect([read.type, wrong.type]).toEqual([Paginator.List, Paginator.List]);
  });

  it('lets the author name the nav and takes aria-labelledby over the default name', () => {
    render(
      <>
        <span id="x">Orders</span>
        <Paginator.Root length={10} pageSize={5}>
          <Paginator.Controls aria-labelledby="x" />
          <Paginator.Controls aria-label="Own" />
        </Paginator.Root>
      </>,
    );
    expect(screen.getByRole('navigation', { name: 'Orders' }).hasAttribute('aria-label')).toBe(false);
    expect(screen.getByRole('navigation', { name: 'Own' })).toBeDefined();
  });

  it('shows the size as plain text with fewer than two options', () => {
    const { container } = render(<Full length={100} pageSize={25} />);
    expect(container.querySelector('.cck-paginator__page-size')?.textContent).toBe('25');
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('adds the current size to the options and sorts them', async () => {
    const user = userEvent.setup();
    render(<Full length={100} pageSize={25} pageSizeOptions={[50, 10]} />);
    await user.click(screen.getByRole('combobox', { name: 'Items per page' }));
    expect((await screen.findAllByRole('option')).map((option) => option.textContent)).toEqual(['10', '25', '50']);
  });

  it('throws outside a Root', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Paginator.Next />)).toThrow('<Paginator.Next> must be placed within <Paginator.Root>');
  });
});

describe('Paginator navigation', () => {
  it('does not change the page when a consumer onClick prevents default on Next or an Item', () => {
    const onPageIndexChange = vi.fn();
    const veto = (event: { preventDefault: () => void }): void => {
      event.preventDefault();
    };
    render(
      <Paginator.Root length={100} pageSize={10} defaultPageIndex={2} onPageIndexChange={onPageIndexChange}>
        <Paginator.RangeLabel />
        <Paginator.Controls>
          <Paginator.Next onClick={veto} />
          <Paginator.Item pageIndex={5} onClick={veto} />
        </Paginator.Controls>
      </Paginator.Root>,
    );
    fireEvent.click(button('Next page'));
    fireEvent.click(button('Page 6'));
    expect(onPageIndexChange).not.toHaveBeenCalled();
    expect(status()).toBe('21–30 of 100');
  });

  it('goes to a page on each press and emits once with reason user', async () => {
    const user = userEvent.setup();
    const onPageIndexChange = vi.fn();
    render(<Example defaultPageIndex={2} onPageIndexChange={onPageIndexChange} />);
    await user.click(button('Next page'));
    expect(onPageIndexChange).toHaveBeenCalledTimes(1);
    expect(onPageIndexChange).toHaveBeenLastCalledWith(3, expect.objectContaining({ reason: 'user' }));
    expect(status()).toBe('31–40 of 237');
    await user.click(button('Previous page'));
    expect(onPageIndexChange).toHaveBeenLastCalledWith(2, expect.objectContaining({ reason: 'user' }));
    await user.click(button('Last page'));
    expect(onPageIndexChange).toHaveBeenLastCalledWith(23, expect.objectContaining({ reason: 'user' }));
    expect(status()).toBe('231–237 of 237');
    await user.click(button('First page'));
    expect(onPageIndexChange).toHaveBeenLastCalledWith(0, expect.objectContaining({ reason: 'user' }));
    await user.click(button('Page 3'));
    expect(onPageIndexChange).toHaveBeenLastCalledWith(2, expect.objectContaining({ reason: 'user' }));
    expect(onPageIndexChange).toHaveBeenCalledTimes(5);
  });

  it('presses with the keyboard: Enter on next, Space on an item', async () => {
    const user = userEvent.setup();
    const onPageIndexChange = vi.fn();
    render(<Example onPageIndexChange={onPageIndexChange} />);
    button('Next page').focus();
    await user.keyboard('{Enter}');
    expect(onPageIndexChange).toHaveBeenLastCalledWith(1, expect.anything());
    button('Page 3').focus();
    await user.keyboard(' ');
    expect(onPageIndexChange).toHaveBeenLastCalledWith(2, expect.anything());
  });

  it('does nothing on the current item or a control that cannot move', async () => {
    const user = userEvent.setup();
    const onPageIndexChange = vi.fn();
    render(<Example onPageIndexChange={onPageIndexChange} />);
    await user.click(button('Page 1'));
    await user.click(button('Previous page'));
    await user.click(button('First page'));
    expect(onPageIndexChange).not.toHaveBeenCalled();
    expect(status()).toBe('1–10 of 237');
  });

  it('emits nothing when a controlled value is written from outside', () => {
    const onPageIndexChange = vi.fn();
    const { rerender } = render(<Example pageIndex={0} onPageIndexChange={onPageIndexChange} />);
    rerender(<Example pageIndex={4} onPageIndexChange={onPageIndexChange} />);
    expect(status()).toBe('41–50 of 237');
    expect(onPageIndexChange).not.toHaveBeenCalled();
  });

  it('shows another page at once over a page the parent keeps', async () => {
    const user = userEvent.setup();
    render(<Example pageIndex={1} onPageIndexChange={() => undefined} />);
    await user.click(button('Next page'));
    expect(status()).toBe('21–30 of 237');
  });

  it('works controlled in a parent state', async () => {
    const user = userEvent.setup();
    function Host(): ReactElement {
      const [page, setPage] = useState(0);
      return <Example pageIndex={page} onPageIndexChange={setPage} />;
    }
    render(<Host />);
    await user.click(button('Page 4'));
    expect(status()).toBe('31–40 of 237');
  });

  it('keeps a page index beyond the last page as given: next and last cannot move', async () => {
    const user = userEvent.setup();
    const onPageIndexChange = vi.fn();
    render(<Example pageIndex={40} onPageIndexChange={onPageIndexChange} />);
    expect(status()).toBe('401–410 of 237');
    expect(button('Next page').getAttribute('aria-disabled')).toBe('true');
    await user.click(button('Last page'));
    await user.click(button('Next page'));
    expect(onPageIndexChange).not.toHaveBeenCalled();
  });
});

describe('Paginator disabled controls', () => {
  it('uses aria-disabled, tabindex -1 and data-disabled, with no native disabled', () => {
    render(<Example />);
    for (const name of ['First page', 'Previous page']) {
      const control = button(name);
      expect(control.getAttribute('aria-disabled')).toBe('true');
      expect(control.getAttribute('tabindex')).toBe('-1');
      expect(control.hasAttribute('data-disabled')).toBe(true);
      expect(control.hasAttribute('disabled')).toBe(false);
    }
    expect(button('Next page').hasAttribute('aria-disabled')).toBe(false);
  });

  it('keeps focus on next when it becomes disabled', async () => {
    const user = userEvent.setup();
    render(<Example defaultPageIndex={22} />);
    button('Next page').focus();
    await user.keyboard('{Enter}');
    expect(button('Next page').getAttribute('aria-disabled')).toBe('true');
    expect(document.activeElement).toBe(button('Next page'));
  });

  it('disables every control, every item and the Select with disabled, the current one too', async () => {
    const user = userEvent.setup();
    const onPageIndexChange = vi.fn();
    const { container } = render(<Example disabled defaultPageIndex={2} onPageIndexChange={onPageIndexChange} />);
    expect(container.firstElementChild?.hasAttribute('data-disabled')).toBe(true);
    const nav = screen.getByRole('navigation');
    for (const control of within(nav).getAllByRole('button')) {
      expect(control.getAttribute('aria-disabled')).toBe('true');
      expect(control.getAttribute('tabindex')).toBe('-1');
      expect(control.hasAttribute('data-disabled')).toBe(true);
    }
    expect(
      screen.getByRole('combobox').hasAttribute('disabled') ||
        screen.getByRole('combobox').getAttribute('aria-disabled') === 'true',
    ).toBe(true);
    await user.click(button('Page 4'));
    await user.click(button('Next page'));
    expect(onPageIndexChange).not.toHaveBeenCalled();
  });
});

describe('Paginator page size', () => {
  it('emits the size, then the page, and keeps the first shown item', async () => {
    const user = userEvent.setup();
    const calls: string[] = [];
    render(
      <Example
        defaultPageIndex={3}
        onPageSizeChange={(size) => calls.push(`size:${String(size)}`)}
        onPageIndexChange={(page) => calls.push(`page:${String(page)}`)}
      />,
    );
    await user.click(screen.getByRole('combobox', { name: 'Items per page' }));
    await user.click(await screen.findByRole('option', { name: '25' }));
    expect(calls).toEqual(['size:25', 'page:1']);
    expect(status()).toBe('26–50 of 237');
  });

  it('emits only the size when the page does not change', async () => {
    const user = userEvent.setup();
    const calls: string[] = [];
    render(
      <Example
        onPageSizeChange={(size) => calls.push(`size:${String(size)}`)}
        onPageIndexChange={(page) => calls.push(`page:${String(page)}`)}
      />,
    );
    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: '50' }));
    expect(calls).toEqual(['size:50']);
  });

  it('goes to a smaller size with a later page', async () => {
    const user = userEvent.setup();
    const onPageIndexChange = vi.fn();
    render(<Example pageSizeOptions={[5, 10, 25]} defaultPageIndex={3} onPageIndexChange={onPageIndexChange} />);
    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: '5' }));
    expect(onPageIndexChange).toHaveBeenCalledWith(6, expect.objectContaining({ reason: 'user' }));
  });

  it.each([
    ['the default', {}, '1–50 of 500'],
    ['the first option', { pageSizeOptions: [20, 40] }, '1–20 of 500'],
    ['the instance size', { pageSizeOptions: [20, 40], pageSize: 40 }, '1–40 of 500'],
    ['the start size', { pageSizeOptions: [20, 40], defaultPageSize: 40 }, '1–40 of 500'],
  ])('resolves the size from %s', (_name, props, text) => {
    render(<Full length={500} {...props} />);
    expect(status()).toBe(text);
  });
});

describe('Paginator empty and range', () => {
  it('shows "0 of 0" and disables every control with no items', () => {
    render(<Example length={0} />);
    expect(status()).toBe('0 of 0');
    for (const name of ['First page', 'Previous page', 'Next page', 'Last page']) {
      expect(button(name).getAttribute('aria-disabled')).toBe('true');
    }
    expect(screen.queryAllByRole('button', { name: /^Page/ })).toHaveLength(0);
  });

  it('disables the controls on a single page', () => {
    render(<Example length={7} />);
    expect(status()).toBe('1–7 of 7');
    expect(button('Next page').getAttribute('aria-disabled')).toBe('true');
    expect(button('Page 1').getAttribute('aria-current')).toBe('page');
  });
});

describe('Paginator page window', () => {
  const items = (): string[] => screen.getAllByRole('button', { name: /^Page \d+$/ }).map((item) => item.textContent);

  /** A harness controlled from the start: the test writes `pageIndex` through the state. */
  function Controlled(props: { readonly showEdges?: boolean; readonly start?: number }): ReactElement {
    const [pageIndex, setPageIndex] = useState(props.start ?? 3);
    return (
      <>
        <Example length={240} pageIndex={pageIndex} onPageIndexChange={setPageIndex} showEdges={props.showEdges} />
        <button
          type="button"
          onClick={() => {
            setPageIndex(5);
          }}
        >
          write 5
        </button>
        <button
          type="button"
          onClick={() => {
            setPageIndex(0);
          }}
        >
          write 0
        </button>
      </>
    );
  }

  it('centres the first draw and keeps the window while the page is drawn', async () => {
    const user = userEvent.setup();
    render(<Controlled />);
    expect(items()).toEqual(['2', '3', '4', '5', '6']);
    await user.click(button('Page 6'));
    expect(items()).toEqual(['2', '3', '4', '5', '6']);
    expect(button('Page 6').getAttribute('aria-current')).toBe('page');
    await user.click(button('Next page'));
    expect(items()).toEqual(['5', '6', '7', '8', '9']);
  });

  it('keeps the window for a page the app writes inside it and centres one outside', async () => {
    const user = userEvent.setup();
    render(<Controlled />);
    await user.click(button('Page 6'));
    await user.click(button('Next page'));
    await user.click(button('write 5'));
    expect(items()).toEqual(['5', '6', '7', '8', '9']);
    await user.click(button('write 0'));
    expect(items()).toEqual(['1', '2', '3', '4', '5']);
  });

  it('keeps the edges and the window on a press of the first control', async () => {
    const user = userEvent.setup();
    render(<Controlled showEdges start={9} />);
    const before = items();
    await user.click(button('First page'));
    expect(items()).toEqual(['1', ...before.filter((page) => page !== '1')]);
    expect(button('Page 1').getAttribute('aria-current')).toBe('page');
  });

  it('draws the current page after a new page size', async () => {
    const user = userEvent.setup();
    render(<Example length={500} defaultPageSize={10} defaultPageIndex={20} />);
    await user.click(screen.getByRole('combobox', { name: 'Items per page' }));
    await user.click(await screen.findByRole('option', { name: '50' }));
    expect(button('Page 5').getAttribute('aria-current')).toBe('page');
  });
});

describe('Paginator in a form', () => {
  it('keeps the picked size, in the Select too, and reports nothing when the form resets', async () => {
    const user = userEvent.setup();
    const calls: string[] = [];
    render(
      <form>
        <Example
          defaultPageIndex={3}
          onPageSizeChange={(size) => calls.push(`size:${String(size)}`)}
          onPageIndexChange={(page) => calls.push(`page:${String(page)}`)}
        />
        <button type="reset">Reset</button>
      </form>,
    );
    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: '25' }));
    calls.length = 0;
    await user.click(button('Reset'));
    expect(calls).toEqual([]);
    expect(status()).toBe('26–50 of 237');
    expect(screen.getByRole('combobox').textContent).toBe('25');
  });
});

describe('Paginator page size without a given size', () => {
  it('follows the options until the user picks a size, and reports nothing for it', async () => {
    const user = userEvent.setup();
    const onPageSizeChange = vi.fn();
    const view = (options?: readonly number[]): ReactElement => (
      <Full length={500} pageSizeOptions={options} onPageSizeChange={onPageSizeChange} />
    );
    const { rerender } = render(view());
    expect(status()).toBe('1–50 of 500');
    rerender(view([10, 25]));
    expect(status()).toBe('1–10 of 500');
    expect(onPageSizeChange).not.toHaveBeenCalled();
    await user.click(screen.getByRole('combobox'));
    expect((await screen.findAllByRole('option')).map((option) => option.textContent)).toEqual(['10', '25']);
    await user.click(screen.getByRole('option', { name: '25' }));
    rerender(view([5, 25]));
    expect(status()).toBe('1–25 of 500');
    expect(onPageSizeChange).toHaveBeenCalledTimes(1);
  });

  it('follows the pageSize of the config, and a defaultPageSize wins over it', () => {
    const view = (pageSize: number, start?: number): ReactElement => (
      <PaginatorConfigProvider pageSize={pageSize}>
        <Full length={500} defaultPageSize={start} />
      </PaginatorConfigProvider>
    );
    const { rerender, unmount } = render(view(20));
    rerender(view(30));
    expect(status()).toBe('1–30 of 500');
    unmount();
    const own = render(view(20, 40));
    own.rerender(view(30, 40));
    expect(status()).toBe('1–40 of 500');
  });
});
