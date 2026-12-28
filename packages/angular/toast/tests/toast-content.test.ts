import { Component, signal } from '@angular/core';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckToastImports } from '../index';
import { ToastBody, flush, must, settle, setup, stubPopover, toasts, useFakeClock } from './fixtures';

beforeEach(() => {
  stubPopover();
  useFakeClock();
});
afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('CckToast.openFromComponent', () => {
  it('draws the own content in the root, with its data, ref and the four parts', async () => {
    const { service } = await setup();
    const ref = service.openFromComponent(ToastBody, { data: 'Own title', id: 'own', duration: 0, type: 'error' });
    await settle();
    const [toast] = toasts();
    expect(toast.getAttribute('data-type')).toBe('error');
    expect(toast.querySelector('.cck-toast__title')?.textContent).toBe('Own title');
    expect(toast.querySelector('.cck-toast__title')?.id).toBe('own-title');
    expect(toast.querySelector('.cck-toast__description')?.id).toBe('own-description');
    expect(toast.getAttribute('aria-labelledby')).toBe('own-title');
    expect(toast.getAttribute('aria-describedby')).toBe('own-description');
    expect(toast.querySelector('button.cck-toast__action')?.textContent).toBe('Act');
    expect(toast.querySelector('button.cck-toast__close')?.getAttribute('aria-label')).toBe('Close');
    expect(ref.instance).toBeInstanceOf(ToastBody);
    expect(ref.instance?.ref).toBe(ref);
    expect(toast.querySelectorAll('.cck-toast__title')).toHaveLength(1);
  });

  it('presses the action of own content as the action of the toast', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTimeAsync(ms) });
    const { service } = await setup();
    const ref = service.openFromComponent(ToastBody, { data: 'x', duration: 0 });
    const seen: boolean[] = [];
    ref.onAction().subscribe(() => seen.push(true));
    await settle();
    await user.click(must(document.querySelector<HTMLElement>('.cck-toast__action')));
    await flush();
    expect(toasts()).toHaveLength(0);
    expect(seen).toEqual([true]);
    expect(ref.instance).toBeNull();
  });
});

describe('cckToastClose with a bound name', () => {
  it('follows a bound aria-label, and takes the label of the config again when it goes away', async () => {
    @Component({ imports: [CckToastImports], template: `<button cckToastClose [aria-label]="own()"></button>` })
    class OwnClose {
      readonly own = signal<string | undefined>('own');
    }
    const { service } = await setup();
    const ref = service.openFromComponent(OwnClose, { duration: 0 });
    await settle();
    const name = (): string | null | undefined =>
      document.querySelector('.cck-toast__close')?.getAttribute('aria-label');
    expect(name()).toBe('own');
    must(ref.instance).own.set('changed');
    await settle();
    expect(name()).toBe('changed');
    must(ref.instance).own.set(undefined);
    await settle();
    expect(name()).toBe('Close');
    must(ref.instance).own.set('');
    await settle();
    expect(name()).toBe('Close');
  });

  it('follows a bound aria-labelledby, and takes the label of the config again when it goes away', async () => {
    @Component({ imports: [CckToastImports], template: `<button cckToastClose [aria-labelledby]="own()"></button>` })
    class LabelledClose {
      readonly own = signal<string | undefined>('own');
    }
    const { service } = await setup();
    const ref = service.openFromComponent(LabelledClose, { duration: 0 });
    await settle();
    const names = (): (string | null | undefined)[] => {
      const close = document.querySelector('.cck-toast__close');
      return [close?.getAttribute('aria-labelledby'), close?.getAttribute('aria-label')];
    };
    expect(names()).toEqual(['own', null]);
    must(ref.instance).own.set('changed');
    await settle();
    expect(names()).toEqual(['changed', null]);
    must(ref.instance).own.set(undefined);
    await settle();
    expect(names()).toEqual([null, 'Close']);
    must(ref.instance).own.set('');
    await settle();
    expect(names()).toEqual([null, 'Close']);
  });
});

describe('CckToast.openFromTemplate', () => {
  it('draws the template with its data and keeps the name the author gave the close button', async () => {
    const { host, service } = await setup();
    const ref = service.openFromTemplate(host.template(), { data: 'Template title', duration: 0 });
    await settle();
    const [toast] = toasts();
    expect(toast.querySelector('.cck-toast__title')?.textContent).toBe('Template title');
    expect(toast.querySelector('.cck-toast__description')?.textContent).toBe('From a template');
    const close = toast.querySelector('#tpl-close');
    expect(close?.getAttribute('aria-label')).toBe('Dismiss it');
    expect(close?.textContent).toBe('x');
    expect(close?.querySelector('svg')).toBeNull();
    ref.dismiss();
    await flush();
    expect(toasts()).toHaveLength(0);
  });
});

describe('toast parts outside a toast', () => {
  it('throw a clear error', async () => {
    @Component({ selector: 'lonely', imports: [CckToastImports], template: `<cck-toast-title>x</cck-toast-title>` })
    class Lonely {
      readonly name = 'lonely';
    }
    await expect(render(Lonely)).rejects.toThrow(/CocoKits: <cck-toast-title> must be placed inside a toast/);
  });
});

describe('cck-toast-icon in own content', () => {
  @Component({
    selector: 'icon-plain',
    imports: [CckToastImports],
    template: `<cck-toast-icon /><cck-toast-description>Text</cck-toast-description>`,
  })
  class IconPlain {
    readonly kind = 'plain';
  }

  @Component({
    selector: 'icon-own',
    imports: [CckToastImports],
    template: `<cck-toast-icon><b id="own-icon">!</b></cck-toast-icon
      ><cck-toast-description>Text</cck-toast-description>`,
  })
  class IconOwn {
    readonly kind = 'own';
  }

  it('shows the icon of the toast without content, and the own content with it', async () => {
    const { service } = await setup();
    service.openFromComponent(IconPlain, { id: 'a', duration: 0, icon: 'check' });
    service.openFromComponent(IconOwn, { id: 'b', duration: 0, icon: 'check' });
    service.openFromComponent(IconPlain, { id: 'c', duration: 0 });
    await settle();
    const [c, b, a] = toasts();
    expect(a.querySelector('.cck-toast__icon')?.getAttribute('aria-hidden')).toBe('true');
    expect(a.querySelector('.cck-toast__icon svg')).not.toBeNull();
    expect(b.querySelector('.cck-toast__icon #own-icon')?.textContent).toBe('!');
    expect(b.querySelector('.cck-toast__icon svg')).toBeNull();
    expect(c.querySelector('.cck-toast__icon')?.children).toHaveLength(0);
  });
});
