import { signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckDatePickerImports } from '../index';
import { content, dayButton, frames, stubOverlayApis, trigger } from './fixtures';

const imports = [...CckDatePickerImports];

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe.each(['cck-date-picker', 'cck-date-range-picker'])('%s openedChange', (tag) => {
  it('reports the Escape that closes a popup opened by open()', async () => {
    const user = userEvent.setup();
    const onOpened = vi.fn();
    await render(
      `<${tag} #picker aria-label="Visit" (openedChange)="onOpened($event)" />
       <button type="button" (click)="picker.open()">show</button>`,
      { imports, componentProperties: { onOpened } },
    );
    await user.click(screen.getByText('show'));
    await frames();
    expect(content()).not.toBeNull();
    expect(onOpened).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    await frames();
    expect(content()).toBeNull();
    expect(onOpened.mock.calls).toEqual([[false]]);
  });

  it('reports the opening by the user after close()', async () => {
    const user = userEvent.setup();
    const onOpened = vi.fn();
    const view = await render(`<${tag} #picker aria-label="Visit" (openedChange)="onOpened($event)" />`, {
      imports,
      componentProperties: { onOpened },
    });
    const picker = view.fixture.debugElement.children[0]?.references.picker as { close(): void };
    await user.click(trigger());
    await frames();
    picker.close();
    view.fixture.detectChanges();
    await frames();
    expect(content()).toBeNull();
    expect(onOpened.mock.calls).toEqual([[true]]);
    await user.click(trigger());
    await frames();
    expect(content()).not.toBeNull();
    expect(onOpened.mock.calls).toEqual([[true], [true]]);
  });

  it.each(['readonly', 'disabled'])('reports the first opening by the user after a time of %s', async (fact) => {
    const user = userEvent.setup();
    const onOpened = vi.fn();
    const locked = signal(false);
    const view = await render(
      `<${tag} aria-label="Visit" [opened]="true" [${fact}]="locked()" (openedChange)="onOpened($event)" />`,
      { imports, componentProperties: { locked, onOpened } },
    );
    await frames();
    expect(content()).not.toBeNull();
    locked.set(true);
    view.fixture.detectChanges();
    await frames();
    expect(content()).toBeNull();
    locked.set(false);
    view.fixture.detectChanges();
    await frames();
    expect(onOpened).not.toHaveBeenCalled();
    await user.click(trigger());
    await frames();
    expect(content()).not.toBeNull();
    expect(onOpened.mock.calls).toEqual([[true]]);
  });

  it.each(['readonly', 'disabled'])(
    'after a time of %s, a bound `opened` opens only once it was false',
    async (fact) => {
      const [locked, isOpen] = [signal(false), signal(true)];
      const onOpened = vi.fn();
      const view = await render(
        `<${tag} aria-label="Visit" [(opened)]="isOpen" [${fact}]="locked()" (openedChange)="onOpened($event)" />`,
        { imports, componentProperties: { locked, isOpen, onOpened } },
      );
      const isShown = async (): Promise<boolean> => {
        view.fixture.detectChanges();
        await frames();
        return content() !== null;
      };
      expect(await isShown()).toBe(true);
      locked.set(true);
      expect(await isShown()).toBe(false);
      locked.set(false);
      expect(await isShown()).toBe(false);
      expect(isOpen()).toBe(true);
      isOpen.set(true);
      expect(await isShown()).toBe(false);
      isOpen.set(false);
      expect(await isShown()).toBe(false);
      isOpen.set(true);
      expect(await isShown()).toBe(true);
      expect(onOpened).not.toHaveBeenCalled();
    },
  );

  it('keeps a two-way bound signal and the popup in step', async () => {
    const user = userEvent.setup();
    const isOpen = signal(false);
    const view = await render(`<${tag} aria-label="Visit" [(opened)]="isOpen" />`, {
      imports,
      componentProperties: { isOpen },
    });
    await user.click(trigger());
    await frames();
    expect(isOpen()).toBe(true);
    await user.keyboard('{Escape}');
    await frames();
    expect(isOpen()).toBe(false);
    expect(content()).toBeNull();
    isOpen.set(true);
    view.fixture.detectChanges();
    await frames();
    expect(content()).not.toBeNull();
    isOpen.set(false);
    view.fixture.detectChanges();
    await frames();
    expect(content()).toBeNull();
  });

  it('reports nothing when the parent writes opened', async () => {
    const isOpen = signal(false);
    const onOpened = vi.fn();
    const view = await render(`<${tag} aria-label="Visit" [opened]="isOpen()" (openedChange)="onOpened($event)" />`, {
      imports,
      componentProperties: { isOpen, onOpened },
    });
    for (const next of [true, false]) {
      isOpen.set(next);
      view.fixture.detectChanges();
      await frames();
      expect(content() !== null).toBe(next);
    }
    expect(onOpened).not.toHaveBeenCalled();
  });
});

describe('Date picker openedChange after a pick', () => {
  it('reports the close by a pick once after open()', async () => {
    const user = userEvent.setup();
    const onOpened = vi.fn();
    await render(
      `<cck-date-picker #picker aria-label="Visit" locale="en-US" defaultFocusedValue="2026-12-05" (openedChange)="onOpened($event)" />
       <button type="button" (click)="picker.open()">show</button>`,
      { imports, componentProperties: { onOpened } },
    );
    await user.click(screen.getByText('show'));
    await frames();
    await user.click(dayButton('2026-12-10'));
    await frames();
    expect(content()).toBeNull();
    expect(onOpened.mock.calls).toEqual([[false]]);
  });
});
