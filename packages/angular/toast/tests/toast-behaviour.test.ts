import { Component, inject } from '@angular/core';
import { render } from '@testing-library/angular';
import { provideCckConfig, provideCckTheme } from '@cocokits/angular-core';
import { defineThemeConfig } from '@cocokits/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckToast, provideCckToast, provideCckToastConfig } from '../index';
import {
  ToastHost,
  flush,
  must,
  settle,
  setup,
  stubPopover,
  toastById,
  toasts,
  useFakeClock,
  viewport,
} from './fixtures';

beforeEach(() => {
  stubPopover();
  useFakeClock();
});
afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

const live = (kind: 'polite' | 'assertive'): HTMLElement | null =>
  document.querySelector<HTMLElement>(`[role="status"][aria-live="${kind}"]`);

describe('announcer', () => {
  it('has both regions before the first toast when the app provides the service, outside the viewport', async () => {
    await render(ToastHost, { providers: [provideCckToast()] });
    for (const kind of ['polite', 'assertive'] as const) {
      expect(live(kind)?.getAttribute('aria-atomic')).toBe('true');
      expect(live(kind)?.textContent).toBe('');
      expect(viewport()?.contains(live(kind))).toBe(false);
    }
    expect(viewport()?.hasAttribute('aria-live')).toBe(false);
  });

  it('adds the text of a new toast without the action and close, with the alt text, and removes it later', async () => {
    const { service } = await setup();
    expect(live('polite')).not.toBeNull();
    service.open('Message deleted', 'Undo', {
      title: 'Deleted',
      actionAltText: 'Restore it from the bin',
      duration: 0,
    });
    service.open('Disk full', undefined, { priority: 'high', duration: 0 });
    await settle();
    // One animation frame later the text is in the region, and it stays there for 1000 ms.
    await vi.advanceTimersByTimeAsync(16);
    expect(live('polite')?.textContent).toBe('Deleted Message deleted Restore it from the bin');
    expect(live('assertive')?.textContent).toBe('Disk full');
    expect(toasts()[0]?.hasAttribute('aria-live')).toBe(false);
    await vi.advanceTimersByTimeAsync(999);
    expect(live('polite')?.textContent).not.toBe('');
    await vi.advanceTimersByTimeAsync(1);
    expect(live('polite')?.textContent).toBe('');
  });

  it('announces an update again only when the text changed', async () => {
    const { service } = await setup();
    const ref = service.open('One', undefined, { duration: 0 });
    await settle();
    await vi.advanceTimersByTimeAsync(16);
    expect(live('polite')?.children).toHaveLength(1);
    ref.update({ type: 'info' });
    await settle();
    await vi.advanceTimersByTimeAsync(80);
    expect(live('polite')?.children).toHaveLength(1);
    ref.update({ message: 'Two' });
    await settle();
    await vi.advanceTimersByTimeAsync(16);
    expect(live('polite')?.children).toHaveLength(2);
  });
});

const press = (init: KeyboardEventInit): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  document.body.dispatchEvent(event);
  return event;
};

describe('hotkey and focus', () => {
  it('moves focus to the viewport with F8 only while a toast is open, and prevents the key only then', async () => {
    const { service } = await setup();
    expect(press({ code: 'F8' }).defaultPrevented).toBe(false);
    service.open('x', undefined, { duration: 0 });
    await settle();
    expect(document.activeElement).toBe(document.body);
    expect(press({ code: 'F8' }).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(viewport());
  });

  it('never takes focus when a toast appears', async () => {
    const { service } = await setup();
    document.getElementById('opener')?.focus();
    service.open('x', 'Go', { duration: 0 });
    await settle();
    expect(document.activeElement).toBe(document.getElementById('opener'));
  });

  it('needs every entry of a custom hotkey, and does nothing for []', async () => {
    @Component({ selector: 'custom-hotkey', template: '' })
    class Custom {
      readonly service = inject(CckToast);
    }
    const { fixture } = await render(Custom, { providers: [provideCckToastConfig({ hotkey: ['altKey', 'KeyT'] })] });
    fixture.componentInstance.service.open('x', undefined, { duration: 0 });
    await settle();
    expect(press({ code: 'KeyT' }).defaultPrevented).toBe(false);
    expect(press({ code: 'KeyT', altKey: true }).defaultPrevented).toBe(true);
    expect(viewport()?.getAttribute('aria-label')).toBe('Notifications (Alt+T)');
  });

  it('does nothing for an empty hotkey', async () => {
    @Component({ selector: 'no-hotkey', template: '' })
    class None {
      readonly service = inject(CckToast);
    }
    const { fixture } = await render(None, { providers: [provideCckToastConfig({ hotkey: [] })] });
    fixture.componentInstance.service.open('x', undefined, { duration: 0 });
    await settle();
    expect(press({ code: 'F8' }).defaultPrevented).toBe(false);
  });

  it('moves focus from a removed toast to the next shown toast, else back to the remembered element', async () => {
    const { service } = await setup();
    const opener = must(document.getElementById('opener'));
    service.open('old', undefined, { id: 'old', duration: 0 });
    const newer = service.open('new', undefined, { id: 'new', duration: 0 });
    await settle();
    opener.focus();
    press({ code: 'F8' });
    toastById('new').focus();
    newer.dismiss();
    await flush();
    expect(document.activeElement).toBe(document.querySelector('[id="old-description"]')?.closest('.cck-toast'));
    service.getToastById('old')?.dismiss();
    await flush();
    expect(document.activeElement).toBe(opener);
  });
});

describe('config', () => {
  @Component({ selector: 'cfg-host', template: '' })
  class Cfg {
    readonly service = inject(CckToast);
  }

  it('reads duration, limit, hotkey label and the close label from the provider', async () => {
    const { fixture } = await render(Cfg, {
      providers: [
        provideCckToastConfig({
          limit: 1,
          duration: 50,
          labels: { close: 'Schliessen', viewport: (hotkey) => `Meldungen (${hotkey})` },
        }),
      ],
    });
    fixture.componentInstance.service.open('a', undefined, { id: 'a' });
    fixture.componentInstance.service.open('b', undefined, { id: 'b' });
    await settle();
    expect(toasts().map((toast) => toast.hasAttribute('data-limited'))).toEqual([false, true]);
    expect(viewport()?.getAttribute('aria-label')).toBe('Meldungen (F8)');
    expect(document.querySelector('.cck-toast__close')?.getAttribute('aria-label')).toBe('Schliessen');
    await vi.advanceTimersByTimeAsync(49);
    await settle();
    expect(toasts()).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(1);
    await flush();
    expect(toasts().map((toast) => toast.hasAttribute('data-limited'))).toEqual([false]);
    await vi.advanceTimersByTimeAsync(49);
    await settle();
    expect(toasts()).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    await flush();
    expect(toasts()).toHaveLength(0);
  });

  it('reads the app-wide toast key, and the config of the provider wins over it', async () => {
    const { fixture } = await render(Cfg, {
      providers: [
        provideCckConfig({ toast: { duration: 0, labels: { close: 'App' } } }),
        provideCckToastConfig({ labels: { close: 'Own' } }),
      ],
    });
    fixture.componentInstance.service.open('a');
    await settle();
    expect(document.querySelector('.cck-toast__close')?.getAttribute('aria-label')).toBe('Own');
    await vi.advanceTimersByTimeAsync(60_000);
    await flush();
    expect(toasts()).toHaveLength(1);
  });

  it('the duration of the toast wins over the config', async () => {
    const { fixture } = await render(Cfg, { providers: [provideCckToastConfig({ duration: 0 })] });
    fixture.componentInstance.service.open('a', undefined, { duration: 30 });
    await settle();
    await vi.advanceTimersByTimeAsync(29);
    await settle();
    expect(toasts()).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(1);
    await flush();
    expect(toasts()).toHaveLength(0);
  });
});

describe('a service in the providers of a component', () => {
  it('has its own stack and config, and closes its toasts when the component is destroyed', async () => {
    @Component({ selector: 'own-stack', providers: [CckToast, provideCckToastConfig({ limit: 1 })], template: '' })
    class OwnStack {
      readonly service = inject(CckToast);
    }
    const { fixture } = await render(OwnStack);
    const own = fixture.componentInstance.service;
    const ref = own.open('own', undefined, { duration: 0 });
    const closed = vi.fn();
    ref.afterDismissed().subscribe(closed);
    await settle();
    expect(document.querySelectorAll('.cck-toast__viewport')).toHaveLength(1);
    fixture.destroy();
    expect(closed).toHaveBeenCalledOnce();
    expect(document.querySelector('.cck-toast')).toBeNull();
  });
});

describe('theme placement', () => {
  const themeConfig = defineThemeConfig({
    name: 'test',
    components: {
      toast: {
        placement: {
          attrName: 'placement',
          values: ['top-start', 'bottom-end'],
          default: 'bottom-end',
          partNames: ['viewport'],
        },
      },
    },
  });

  it('renders data-placement from the provideCckTheme override', async () => {
    await render(ToastHost, {
      providers: [provideCckTheme(themeConfig, { toast: { placement: 'top-start' } })],
    });
    expect(viewport()?.getAttribute('data-placement')).toBe('top-start');
  });

  it('renders the default placement of the theme', async () => {
    await render(ToastHost, { providers: [provideCckTheme(themeConfig)] });
    expect(viewport()?.getAttribute('data-placement')).toBe('bottom-end');
  });

  it('renders no placement without a theme', async () => {
    await render(ToastHost);
    expect(viewport()?.hasAttribute('data-placement')).toBe(false);
  });
});

describe('theme attributes of the root', () => {
  const themeConfig = defineThemeConfig({
    name: 'test',
    components: {
      toast: { elevation: { attrName: 'elevation', values: ['low', 'high'], default: 'high', partNames: ['root'] } },
    },
  });

  it('renders the attribute a theme gives the root on each toast', async () => {
    const { fixture } = await render(ToastHost, { providers: [provideCckTheme(themeConfig)] });
    fixture.componentInstance.service.open('a', undefined, { duration: 0 });
    await settle();
    expect(toasts()[0]?.getAttribute('data-elevation')).toBe('high');
    expect(viewport()?.hasAttribute('data-elevation')).toBe(false);
  });
});

describe('window focus', () => {
  it('keeps a toast open while the window has no focus and closes it after focus', async () => {
    const { service } = await setup();
    service.open('Saved', undefined, { duration: 1000 });
    await settle();
    window.dispatchEvent(new Event('blur'));
    await vi.advanceTimersByTimeAsync(3000);
    await settle();
    expect(toasts()).toHaveLength(1);
    window.dispatchEvent(new Event('focus'));
    await vi.advanceTimersByTimeAsync(1500);
    await settle();
    expect(toasts()).toHaveLength(0);
  });
});
