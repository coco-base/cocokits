import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { paginatorMeta } from '@cocokits/machines/paginator';
import { CckPaginatorImports } from '../index';
import { stubOverlayApis } from './overlay-stubs';

@Component({
  imports: [...CckPaginatorImports],
  template: `<cck-paginator
    [length]="length()"
    [(pageIndex)]="pageIndex"
    [(pageSize)]="pageSize"
    [pageSizeOptions]="options()"
    [disabled]="disabled()"
    [siblingCount]="1"
    showFirstLastButtons
    showPageLinks
    (pageIndexChange)="log.push(['index', $event])"
    (pageSizeChange)="log.push(['size', $event])"
  />`,
})
class Host {
  readonly length = signal(237);
  readonly pageIndex = signal(0);
  readonly pageSize = signal<number | undefined>(10);
  readonly options = signal<readonly number[]>([5, 10, 25]);
  readonly disabled = signal(false);
  readonly log: [string, number | undefined][] = [];
}

@Component({
  imports: [...CckPaginatorImports],
  template: `<cck-paginator
    [length]="length()"
    [(pageIndex)]="pageIndex"
    [(pageSize)]="pageSize"
    [pageSizeOptions]="[5, 10, 25]"
    [showEdges]="showEdges()"
    showFirstLastButtons
    showPageLinks
  />`,
})
class WindowHost {
  readonly length = signal(237);
  readonly pageIndex = signal(0);
  readonly pageSize = signal<number | undefined>(10);
  readonly showEdges = signal(false);
}

const btn = (name: string): HTMLElement => screen.getByRole('button', { name });
const range = (): string => screen.getByRole('status').textContent.trim();

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('Paginator', () => {
  it('draws the parts of the anatomy with their roles and names', async () => {
    const { container } = await render(Host);
    const root = container.querySelector('cck-paginator');
    expect(root?.className).toBe('cck-paginator');
    expect(root?.hasAttribute('role')).toBe(false);
    const nav = screen.getByRole('navigation', { name: 'Pagination' });
    expect(nav.className).toBe('cck-paginator__controls');
    const status = screen.getByRole('status');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.getAttribute('aria-atomic')).toBe('true');
    expect(range()).toBe('1–10 of 237');
    expect(root?.querySelector('.cck-paginator__page-size-label')?.getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByRole('combobox', { name: 'Items per page' })).toBeTruthy();
    expect(root?.querySelector('.cck-paginator__ellipsis')).toBeNull();
    const current = btn('Page 1');
    expect(current.getAttribute('aria-current')).toBe('page');
    expect(current.hasAttribute('data-current')).toBe(true);
    expect(btn('Page 2').hasAttribute('aria-current')).toBe(false);
    expect(root?.querySelectorAll('.cck-paginator__item')).toHaveLength(3);
  });

  it('draws every part as the element the meta names, and the root as the tag', async () => {
    const { container, fixture } = await render(WindowHost);
    fixture.componentInstance.showEdges.set(true);
    fixture.componentInstance.pageIndex.set(9);
    await fixture.whenStable();
    const part = (name: string): Element[] =>
      Array.from(container.querySelectorAll(`.cck-paginator__${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`));
    const elements = paginatorMeta.defaultElements ?? {};
    expect(container.querySelector('cck-paginator')?.localName).toBe('cck-paginator');
    for (const name of Object.keys(elements).filter((key) => key !== 'root')) {
      const found = part(name);
      expect(found.length, name).toBeGreaterThan(0);
      for (const element of found) expect(element.localName, name).toBe(elements[name as keyof typeof elements]);
    }
  });

  it('disables the controls that cannot move with aria-disabled, tabindex -1 and no disabled attribute', async () => {
    const { fixture } = await render(Host);
    for (const name of ['First page', 'Previous page']) {
      const control = btn(name);
      expect(control.getAttribute('aria-disabled')).toBe('true');
      expect(control.getAttribute('tabindex')).toBe('-1');
      expect(control.hasAttribute('data-disabled')).toBe(true);
      expect(control.hasAttribute('disabled')).toBe(false);
    }
    expect(btn('Next page').hasAttribute('aria-disabled')).toBe(false);
    fixture.componentInstance.pageIndex.set(23);
    await fixture.whenStable();
    expect(btn('Next page').getAttribute('aria-disabled')).toBe('true');
    expect(btn('Last page').getAttribute('aria-disabled')).toBe('true');
    expect(range()).toBe('231–237 of 237');
  });

  it('emits the new page once for a control or item, nothing for the current item or a blocked control', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    await user.click(btn('Next page'));
    expect(host.pageIndex()).toBe(1);
    await user.click(btn('Page 3'));
    expect(host.pageIndex()).toBe(2);
    await user.click(btn('Last page'));
    expect(host.pageIndex()).toBe(23);
    await user.click(btn('First page'));
    await user.click(btn('Previous page'));
    await user.click(btn('Page 1'));
    expect(host.log).toEqual([
      ['index', 1],
      ['index', 2],
      ['index', 23],
      ['index', 0],
    ]);
  });

  it('keeps the page window still when a visible page is pressed, and moves it when the page leaves the window', async () => {
    const user = userEvent.setup();
    const { container } = await render(Host);
    const items = (): string[] =>
      Array.from(container.querySelectorAll('.cck-paginator__item'), (item) => item.textContent.trim());
    expect(items()).toEqual(['1', '2', '3']);
    await user.click(btn('Page 3'));
    expect(items()).toEqual(['1', '2', '3']);
    await user.click(btn('Next page'));
    expect(items()).toEqual(['3', '4', '5']);
    await user.click(btn('Page 5'));
    expect(items()).toEqual(['3', '4', '5']);
    await user.click(btn('Page 3'));
    expect(items()).toEqual(['3', '4', '5']);
  });

  describe('page window', () => {
    const items = (container: Element): string[] =>
      Array.from(container.querySelectorAll('.cck-paginator__item'), (item) => item.textContent.trim());

    it('keeps the window for an app-written page inside it and re-centres it for one outside', async () => {
      const user = userEvent.setup();
      const { container, fixture } = await render(WindowHost);
      const host = fixture.componentInstance;
      expect(items(container)).toEqual(['1', '2', '3', '4', '5']);
      await user.click(btn('Page 5'));
      await user.click(btn('Next page'));
      expect(items(container)).toEqual(['4', '5', '6', '7', '8']);
      host.pageIndex.set(5);
      await fixture.whenStable();
      expect(items(container)).toEqual(['4', '5', '6', '7', '8']);
      host.pageIndex.set(0);
      await fixture.whenStable();
      expect(items(container)).toEqual(['1', '2', '3', '4', '5']);
    });

    it('keeps the window after a press on a page of it with showEdges', async () => {
      const user = userEvent.setup();
      const { container, fixture } = await render(WindowHost);
      const host = fixture.componentInstance;
      host.showEdges.set(true);
      host.pageIndex.set(9);
      await fixture.whenStable();
      const before = items(container);
      expect(before).toContain('10');
      await user.click(btn('Page 1'));
      expect(host.pageIndex()).toBe(0);
      expect(items(container)).toEqual(before);
      expect(btn('Page 1').getAttribute('aria-current')).toBe('page');
    });

    it('keeps the edges and the window on a press of the first control with showEdges', async () => {
      const user = userEvent.setup();
      const { container, fixture } = await render(WindowHost);
      const host = fixture.componentInstance;
      host.length.set(200);
      host.showEdges.set(true);
      host.pageIndex.set(9);
      await fixture.whenStable();
      await user.click(btn('First page'));
      expect(host.pageIndex()).toBe(0);
      expect(items(container)).toEqual(['1', '8', '9', '10', '11', '12', '20']);
      expect(btn('Page 1').getAttribute('aria-current')).toBe('page');
    });

    it('draws the window of the new size around the page the size change led to', async () => {
      const user = userEvent.setup();
      const { container, fixture } = await render(WindowHost);
      const host = fixture.componentInstance;
      host.pageSize.set(5);
      await fixture.whenStable();
      await user.click(btn('Page 5'));
      await user.click(btn('Next page'));
      expect(items(container)).toEqual(['4', '5', '6', '7', '8']);
      host.pageIndex.set(20);
      await fixture.whenStable();
      await user.click(screen.getByRole('combobox'));
      await user.click(await screen.findByRole('option', { name: '25' }));
      expect(host.pageIndex()).toBe(4);
      expect(items(container)).toEqual(['3', '4', '5', '6', '7']);
    });
  });

  it('keeps focus on a control that becomes disabled', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    fixture.componentInstance.pageIndex.set(22);
    await fixture.whenStable();
    const next = btn('Next page');
    next.focus();
    await user.click(next);
    expect(next.getAttribute('aria-disabled')).toBe('true');
    expect(document.activeElement).toBe(next);
  });

  it('emits nothing for a value written from outside', async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.pageIndex.set(4);
    fixture.componentInstance.pageSize.set(25);
    await fixture.whenStable();
    expect(fixture.componentInstance.log).toEqual([]);
    expect(range()).toBe('101–125 of 237');
  });

  it('keeps a page beyond the last one as given', async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.pageIndex.set(30);
    await fixture.whenStable();
    expect(range()).toBe('301–310 of 237');
    expect(btn('Next page').getAttribute('aria-disabled')).toBe('true');
  });

  it('disables every control and item, the current one too, and the Select', async () => {
    const { container, fixture } = await render(Host);
    fixture.componentInstance.disabled.set(true);
    await fixture.whenStable();
    expect(container.querySelector('cck-paginator')?.hasAttribute('data-disabled')).toBe(true);
    const buttons = container.querySelectorAll('nav button');
    expect(buttons.length).toBe(7);
    for (const button of buttons) {
      expect(button.getAttribute('aria-disabled')).toBe('true');
      expect(button.getAttribute('tabindex')).toBe('-1');
      expect(button.hasAttribute('disabled')).toBe(false);
    }
    expect(screen.getByRole('combobox').hasAttribute('disabled')).toBe(true);
    await userEvent.setup().click(btn('Next page'));
    expect(fixture.componentInstance.log).toEqual([]);
  });

  it('picks a size: emits pageSize, then pageIndex when it moved, and keeps the first shown item', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.pageIndex.set(3);
    await fixture.whenStable();
    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: '25' }));
    expect(host.log).toEqual([
      ['size', 25],
      ['index', 1],
    ]);
    expect(host.pageSize()).toBe(25);
    expect(range()).toBe('26–50 of 237');
    host.log.length = 0;
    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: '25' }));
    expect(host.log).toEqual([]);
  });

  it('shows the size as plain text with fewer than two displayed options', async () => {
    const { container, fixture } = await render(Host);
    fixture.componentInstance.options.set([]);
    fixture.componentInstance.pageSize.set(10);
    await fixture.whenStable();
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(container.querySelector('.cck-paginator__page-size')?.textContent.trim()).toBe('10');
  });

  it('draws the four default icons without a theme', async () => {
    const { container } = await render(Host);
    const icons = container.querySelectorAll('nav > button cck-svg-icon');
    expect(icons).toHaveLength(4);
    for (const icon of icons) expect(icon.querySelector('svg')).not.toBeNull();
  });
});

@Component({
  imports: [...CckPaginatorImports],
  template: `<form>
    <cck-paginator
      [length]="237"
      [(pageIndex)]="pageIndex"
      [(pageSize)]="pageSize"
      [pageSizeOptions]="[5, 10, 25]"
      (pageIndexChange)="log.push(['index', $event])"
      (pageSizeChange)="log.push(['size', $event])"
    />
    <button type="reset">Reset</button>
  </form>`,
})
class FormHost {
  readonly pageIndex = signal(3);
  readonly pageSize = signal<number | undefined>(10);
  readonly log: [string, number | undefined][] = [];
}

describe('Paginator in a form', () => {
  it('keeps the picked size, in the Select too, and emits nothing when the form resets', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(FormHost);
    const host = fixture.componentInstance;
    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: '25' }));
    host.log.length = 0;
    await user.click(btn('Reset'));
    await fixture.whenStable();
    expect(host.log).toEqual([]);
    expect(host.pageSize()).toBe(25);
    expect(range()).toBe('26–50 of 237');
    expect(screen.getByRole('combobox').textContent.trim()).toBe('25');
    // The Select still offers the old size after the reset.
    await user.click(screen.getByRole('combobox'));
    await user.click(await screen.findByRole('option', { name: '10' }));
    expect(host.log).toEqual([
      ['size', 10],
      ['index', 2],
    ]);
  });
});
