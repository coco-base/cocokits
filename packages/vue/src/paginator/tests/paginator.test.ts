// @vitest-environment jsdom
import { cleanup, screen, within } from '@testing-library/vue';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, ref } from 'vue';
import {
  PaginatorControls,
  PaginatorEllipsis,
  PaginatorItem,
  PaginatorList,
  PaginatorNext,
  PaginatorPrevious,
  PaginatorRangeLabel,
  PaginatorRoot,
} from '../index';
import { example, full, mountView, stubOverlayBrowser } from './fixtures';

beforeEach(stubOverlayBrowser);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const button = (name: string): HTMLElement => screen.getByRole('button', { name });
const status = (): string => screen.getByRole('status').textContent;

describe('Paginator structure and ARIA', () => {
  it('renders the parts with their classes, roles and names', () => {
    const { container } = mountView(() => example({ defaultPageIndex: 2 }));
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
    expect(label?.tagName).toBe('SPAN');
    expect(label?.getAttribute('aria-hidden')).toBe('true');
    expect(label?.textContent).toBe('Items per page');
    expect(container.querySelector('.cck-paginator__page-size')?.tagName).toBe('DIV');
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
    expect(container.querySelector('.cck-paginator__list')?.tagName).toBe('DIV');
  });

  it('marks only the current item with aria-current and data-current', () => {
    mountView(() => example({ defaultPageIndex: 2 }));
    expect(document.querySelectorAll('[data-current]')).toHaveLength(1);
    const current = document.querySelector('[data-current]');
    expect(current?.getAttribute('aria-current')).toBe('page');
    expect(current?.textContent).toBe('3');
    expect(current?.getAttribute('aria-label')).toBe('Page 3');
    expect(document.querySelectorAll('[aria-current]')).toHaveLength(1);
  });

  it('draws the default icons and lets slots replace the icon, the number and the ellipsis', () => {
    const { container } = mountView(() =>
      h(PaginatorRoot, { length: 100, pageSize: 10, showEdges: true, defaultPageIndex: 5 }, () =>
        h(PaginatorControls, null, () => [
          h(PaginatorPrevious, null, () => 'Back'),
          h(PaginatorNext),
          h(PaginatorList, null, {
            default: ({ items }: { items: readonly { type: string; pageIndex?: number }[] }) =>
              items.map((item) =>
                item.type === 'page'
                  ? h(PaginatorItem, { pageIndex: item.pageIndex ?? 0 }, () => `#${String((item.pageIndex ?? 0) + 1)}`)
                  : h(PaginatorEllipsis, null, () => '--'),
              ),
          }),
        ]),
      ),
    );
    expect(button('Previous page').textContent).toBe('Back');
    expect(button('Previous page').querySelector('svg')).toBeNull();
    expect(button('Next page').querySelector('svg')).not.toBeNull();
    expect(button('Page 6').textContent).toBe('#6');
    expect(container.querySelector('.cck-paginator__ellipsis')?.textContent).toBe('--');
  });

  it('draws the default ellipsis and takes the parts as and attrs', () => {
    const { container } = mountView(() =>
      h(
        PaginatorRoot,
        { length: 200, pageSize: 10, showEdges: true, defaultPageIndex: 10, as: 'section', id: 'x' },
        () => h(PaginatorList),
      ),
    );
    const root = container.firstElementChild;
    expect(root?.tagName).toBe('SECTION');
    expect(root?.id).toBe('x');
    const ellipsis = container.querySelector('.cck-paginator__ellipsis');
    expect(ellipsis?.textContent).toBe('…');
    expect(ellipsis?.getAttribute('aria-hidden')).toBe('true');
    expect(ellipsis?.tagName).toBe('SPAN');
  });

  it('lets the author name the nav and takes aria-labelledby over the default name', () => {
    mountView(() => [
      h('span', { id: 'x' }, 'Orders'),
      h(PaginatorRoot, { length: 10, pageSize: 5 }, () => [
        h(PaginatorControls, { 'aria-labelledby': 'x' }),
        h(PaginatorControls, { 'aria-label': 'Own' }),
      ]),
    ]);
    expect(screen.getByRole('navigation', { name: 'Orders' }).hasAttribute('aria-label')).toBe(false);
    expect(screen.getByRole('navigation', { name: 'Own' })).toBeDefined();
  });

  it('shows the size as plain text with fewer than two options', () => {
    const { container } = mountView(() => full({ length: 100, pageSize: 25 }));
    expect(container.querySelector('.cck-paginator__page-size')?.textContent).toBe('25');
    expect(screen.queryByRole('combobox')).toBeNull();
  });

  it('adds the current size to the options and sorts them', async () => {
    const user = userEvent.setup();
    mountView(() => full({ length: 100, pageSize: 25, pageSizeOptions: [50, 10] }));
    await user.click(screen.getByRole('combobox', { name: 'Items per page' }));
    expect((await screen.findAllByRole('option')).map((option) => option.textContent)).toEqual(['10', '25', '50']);
  });

  it('throws outside a Root', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(() => mountView(() => h(PaginatorNext))).toThrow('<PaginatorNext> must be used inside');
  });
});

describe('Paginator navigation', () => {
  it('goes to a page on each press and emits once per press', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() => example({ defaultPageIndex: 2, 'onUpdate:pageIndex': onUpdate }));
    await user.click(button('Next page'));
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate).toHaveBeenLastCalledWith(3);
    expect(status()).toBe('31–40 of 237');
    await user.click(button('Previous page'));
    expect(onUpdate).toHaveBeenLastCalledWith(2);
    await user.click(button('Last page'));
    expect(onUpdate).toHaveBeenLastCalledWith(23);
    expect(status()).toBe('231–237 of 237');
    await user.click(button('First page'));
    expect(onUpdate).toHaveBeenLastCalledWith(0);
    await user.click(button('Page 3'));
    expect(onUpdate).toHaveBeenLastCalledWith(2);
    expect(onUpdate).toHaveBeenCalledTimes(5);
  });

  it('presses with the keyboard: Enter on next, Space on an item', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() => example({ 'onUpdate:pageIndex': onUpdate }));
    button('Next page').focus();
    await user.keyboard('{Enter}');
    expect(onUpdate).toHaveBeenLastCalledWith(1);
    button('Page 3').focus();
    await user.keyboard(' ');
    expect(onUpdate).toHaveBeenLastCalledWith(2);
  });

  const prevent = (event: MouseEvent): void => {
    event.preventDefault();
  };
  it.each([
    ['Next', () => h(PaginatorNext, { onClick: prevent }), 'Next page'],
    ['Item', () => h(PaginatorItem, { pageIndex: 4, onClick: prevent }), 'Page 5'],
  ])('sends no press when a consumer click on %s calls preventDefault', async (_part, part, name) => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() =>
      h(PaginatorRoot, { length: 237, defaultPageSize: 10, 'onUpdate:pageIndex': onUpdate }, () =>
        h(PaginatorControls, null, () => part()),
      ),
    );
    await user.click(button(name));
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('does nothing on the current item or a control that cannot move', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() => example({ 'onUpdate:pageIndex': onUpdate }));
    await user.click(button('Page 1'));
    await user.click(button('Previous page'));
    await user.click(button('First page'));
    expect(onUpdate).not.toHaveBeenCalled();
    expect(status()).toBe('1–10 of 237');
  });

  it('emits nothing when a bound value is written from outside', async () => {
    const onUpdate = vi.fn();
    const page = ref(0);
    mountView(() => example({ pageIndex: page.value, 'onUpdate:pageIndex': onUpdate }));
    page.value = 4;
    await vi.waitFor(() => {
      expect(status()).toBe('41–50 of 237');
    });
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it('keeps the old page when a bound parent does not update the value', async () => {
    const user = userEvent.setup();
    mountView(() => example({ pageIndex: 1, 'onUpdate:pageIndex': () => undefined }));
    await user.click(button('Next page'));
    expect(status()).toBe('11–20 of 237');
  });

  it('works with v-model in a parent state', async () => {
    const user = userEvent.setup();
    const Host = defineComponent({
      setup() {
        const page = ref(0);
        return () => example({ pageIndex: page.value, 'onUpdate:pageIndex': (next: number) => (page.value = next) });
      },
    });
    mountView(() => h(Host));
    await user.click(button('Page 4'));
    expect(status()).toBe('31–40 of 237');
  });

  it('keeps a page index beyond the last page as given: next and last cannot move', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() => example({ pageIndex: 40, 'onUpdate:pageIndex': onUpdate }));
    expect(status()).toBe('401–410 of 237');
    expect(button('Next page').getAttribute('aria-disabled')).toBe('true');
    await user.click(button('Last page'));
    await user.click(button('Next page'));
    expect(onUpdate).not.toHaveBeenCalled();
  });
});

describe('Paginator disabled controls', () => {
  it('uses aria-disabled, tabindex -1 and data-disabled, with no native disabled', () => {
    mountView(() => example());
    for (const name of ['First page', 'Previous page']) {
      const control = button(name);
      expect(control.getAttribute('aria-disabled')).toBe('true');
      expect(control.getAttribute('tabindex')).toBe('-1');
      expect(control.hasAttribute('data-disabled')).toBe(true);
      expect(control.hasAttribute('disabled')).toBe(false);
    }
    expect(button('Next page').hasAttribute('aria-disabled')).toBe(false);
    expect(button('Next page').getAttribute('type')).toBe('button');
  });

  it('keeps focus on next when it becomes disabled', async () => {
    const user = userEvent.setup();
    mountView(() => example({ defaultPageIndex: 22 }));
    button('Next page').focus();
    await user.keyboard('{Enter}');
    expect(button('Next page').getAttribute('aria-disabled')).toBe('true');
    expect(document.activeElement).toBe(button('Next page'));
  });

  it('disables every control, every item and the Select with disabled, the current one too', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    const { container } = mountView(() =>
      example({ disabled: true, defaultPageIndex: 2, 'onUpdate:pageIndex': onUpdate }),
    );
    expect(container.firstElementChild?.hasAttribute('data-disabled')).toBe(true);
    for (const control of within(screen.getByRole('navigation')).getAllByRole('button')) {
      expect(control.getAttribute('aria-disabled')).toBe('true');
      expect(control.getAttribute('tabindex')).toBe('-1');
      expect(control.hasAttribute('data-disabled')).toBe(true);
    }
    const select = screen.getByRole('combobox');
    expect(select.hasAttribute('disabled') || select.getAttribute('aria-disabled') === 'true').toBe(true);
    await user.click(button('Page 4'));
    await user.click(button('Next page'));
    expect(onUpdate).not.toHaveBeenCalled();
  });
});

describe('Paginator page size', () => {
  it('emits the size, then the page, and keeps the first shown item', async () => {
    const user = userEvent.setup();
    const calls: string[] = [];
    mountView(() =>
      example({
        defaultPageIndex: 3,
        'onUpdate:pageSize': (size: number) => calls.push(`size:${String(size)}`),
        'onUpdate:pageIndex': (page: number) => calls.push(`page:${String(page)}`),
      }),
    );
    await user.click(screen.getByRole('combobox', { name: 'Items per page' }));
    await user.click(await screen.findByRole('option', { name: '25' }));
    expect(calls).toEqual(['size:25', 'page:1']);
    expect(status()).toBe('26–50 of 237');
  });

  it('emits only the size when the page does not change', async () => {
    const user = userEvent.setup();
    const calls: string[] = [];
    mountView(() =>
      example({
        'onUpdate:pageSize': (size: number) => calls.push(`size:${String(size)}`),
        'onUpdate:pageIndex': (page: number) => calls.push(`page:${String(page)}`),
      }),
    );
    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: '50' }));
    expect(calls).toEqual(['size:50']);
  });

  it('goes to a smaller size with a later page', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    mountView(() => example({ pageSizeOptions: [5, 10, 25], defaultPageIndex: 3, 'onUpdate:pageIndex': onUpdate }));
    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: '5' }));
    expect(onUpdate).toHaveBeenCalledWith(6);
  });

  it.each([
    ['the default', {}, '1–50 of 500'],
    ['the first option', { pageSizeOptions: [20, 40] }, '1–20 of 500'],
    ['the instance size', { pageSizeOptions: [20, 40], pageSize: 40 }, '1–40 of 500'],
    ['the start size', { pageSizeOptions: [20, 40], defaultPageSize: 40 }, '1–40 of 500'],
  ])('resolves the size from %s', (_name, props, text) => {
    mountView(() => full({ length: 500, ...props }));
    expect(status()).toBe(text);
  });
});

describe('Paginator empty and range', () => {
  it('shows "0 of 0" and disables every control with no items', () => {
    mountView(() => example({ length: 0 }));
    expect(status()).toBe('0 of 0');
    for (const name of ['First page', 'Previous page', 'Next page', 'Last page']) {
      expect(button(name).getAttribute('aria-disabled')).toBe('true');
    }
    expect(screen.queryAllByRole('button', { name: /^Page/ })).toHaveLength(0);
  });

  it('disables the controls on a single page', () => {
    mountView(() => example({ length: 7 }));
    expect(status()).toBe('1–7 of 7');
    expect(button('Next page').getAttribute('aria-disabled')).toBe('true');
    expect(button('Page 1').getAttribute('aria-current')).toBe('page');
  });

  it('takes asChild on a part and keeps the own element', () => {
    const { container } = mountView(() =>
      h(PaginatorRoot, { length: 10, pageSize: 5 }, () =>
        h(PaginatorRangeLabel, { asChild: true }, () => h('p', { class: 'mine' })),
      ),
    );
    const range = container.querySelector('p.mine');
    expect(range?.getAttribute('role')).toBe('status');
    expect(range?.className).toContain('cck-paginator__range-label');
    expect(range?.textContent).toBe('1–5 of 10');
  });
});
