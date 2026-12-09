import { Component, Injector, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import { provideCckIcons, provideCckTheme } from '@cocokits/angular-core';
import {
  CckMessageDialog,
  CckMessageDialogImports,
  provideCckMessageDialogConfig,
} from '@cocokits/angular/message-dialog';
import { cocokitsThemeConfig, cocokitsThemeIcons } from '@cocokits/theme-cocokits';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CckMessageDialogTheme,
  CckThemedMessageDialog,
  type CckMessageDialogTone,
  type CckThemedAlertDialogOptions,
} from '../src/index';
import { providers } from './helpers';

/** jsdom has no Popover API and no modal dialog: the stubs show a popover and mark a modal dialog as open. */
function stubOverlayApis(): void {
  Object.defineProperty(document.documentElement, 'scrollHeight', { configurable: true, value: 2000 });
  const matches = Object.getOwnPropertyDescriptor(Element.prototype, 'matches')?.value as (
    this: Element,
    selector: string,
  ) => boolean;
  vi.spyOn(Element.prototype, 'matches').mockImplementation(function (this: Element, selector: string) {
    if (selector === ':modal') return this.localName === 'dialog' && this.hasAttribute('data-modal');
    return matches.call(this, selector);
  });
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    this.style.display = 'block';
  };
  HTMLElement.prototype.hidePopover = vi.fn();
  Element.prototype.scrollIntoView = vi.fn();
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
    this.setAttribute('data-modal', '');
    this.querySelector<HTMLElement>('[autofocus], a[href], button, input, select, textarea')?.focus();
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute('open');
    this.removeAttribute('data-modal');
    this.dispatchEvent(new Event('close'));
  };
}

beforeEach(stubOverlayApis);
afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.removeAttribute('style');
  document.body.innerHTML = '';
});

@Component({ template: '' })
class Host {
  readonly themed = inject(CckThemedMessageDialog);
  readonly base = inject(CckMessageDialog);
  readonly injector = inject(Injector);
}

async function setup(override?: { tone?: string | null }): Promise<Host> {
  TestBed.configureTestingModule({
    providers: [
      provideCckTheme(cocokitsThemeConfig, override ? { 'message-dialog': override as never } : undefined),
      provideCckIcons({ icons: cocokitsThemeIcons }),
    ],
  });
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  return fixture.componentInstance;
}

/** The tone on the icon and the confirm part of every open message dialog. */
const tones = (): { icon: string | null; confirm: string | null }[] =>
  [...document.querySelectorAll('cck-message-dialog')].map((root) => ({
    icon: root.querySelector('.cck-message-dialog__icon')?.getAttribute('data-cck-color') ?? null,
    confirm: root.querySelector('.cck-message-dialog__confirm')?.getAttribute('data-cck-color') ?? null,
  }));

describe('the themed message dialog service', () => {
  it('criterion 16: tone danger draws data-cck-color on the icon and the confirm part only', async () => {
    const host = await setup();
    host.themed.confirm({ title: 'Delete?', description: 'Gone.', icon: 'close', tone: 'danger' });
    await screen.findByRole('alertdialog');
    expect(tones()).toEqual([{ icon: 'danger', confirm: 'danger' }]);
    const root = document.querySelector('cck-message-dialog');
    expect(root?.hasAttribute('data-cck-color')).toBe(false);
    expect(root?.querySelector('.cck-message-dialog__cancel')?.hasAttribute('data-cck-color')).toBe(false);
  });

  it('renders the default tone without one, the override over it, and the own value over both', async () => {
    const plain = await setup();
    plain.themed.alert({ title: 'Saved', description: 'Done.', icon: 'check' });
    await screen.findByRole('alertdialog');
    expect(tones()).toEqual([{ icon: 'brand', confirm: 'brand' }]);
    TestBed.resetTestingModule();
    document.body.innerHTML = '';
    const overridden = await setup({ tone: 'info' });
    overridden.themed.alert({ title: 'One', description: 'Done.', icon: 'check' });
    overridden.themed.alert({ title: 'Two', description: 'Done.', icon: 'check', tone: 'warning' });
    await screen.findByRole('alertdialog', { name: 'Two' });
    expect(tones()).toEqual([
      { icon: 'info', confirm: 'info' },
      { icon: 'warning', confirm: 'warning' },
    ]);
  });

  it('removes the attribute for null', async () => {
    const host = await setup();
    host.themed.alert({ title: 'Plain', description: 'Done.', icon: 'check', tone: null });
    await screen.findByRole('alertdialog');
    expect(tones()).toEqual([{ icon: null, confirm: null }]);
  });

  it('keeps two dialogs with their own tones, and the base service renders the default', async () => {
    const host = await setup();
    host.themed.confirm({ title: 'First', description: 'a', icon: 'close', tone: 'danger' });
    host.themed.prompt({ title: 'Second', icon: 'check', field: { type: 'input', label: 'Name' }, tone: 'success' });
    host.base.alert({ title: 'Third', description: 'c', icon: 'check' });
    await vi.waitFor(() => {
      expect(tones()).toHaveLength(3);
    });
    expect(tones()).toEqual([
      { icon: 'danger', confirm: 'danger' },
      { icon: 'success', confirm: 'success' },
      { icon: 'brand', confirm: 'brand' },
    ]);
  });

  it('keeps the injector of the call: the config provided there reaches the view, with the tone', async () => {
    const host = await setup();
    const injector = Injector.create({
      providers: [provideCckMessageDialogConfig({ labels: { confirm: 'Yes, remove' } })],
      parent: host.injector,
    });
    const ref = host.themed.confirm({ title: 'Delete?', description: 'Gone.', tone: 'danger', injector });
    await screen.findByRole('alertdialog');
    expect(document.querySelector('.cck-message-dialog__confirm')?.textContent.trim()).toBe('Yes, remove');
    expect(tones()[0]?.confirm).toBe('danger');
    const answers: unknown[] = [];
    ref.afterClosed().subscribe((value) => answers.push(value));
    document.querySelector<HTMLElement>('.cck-message-dialog__confirm')?.click();
    await vi.waitFor(() => {
      expect(answers).toEqual([true]);
    });
  });

  it('reads the config from the injector given with the call, with the tone', async () => {
    @Component({ template: '', providers: [provideCckMessageDialogConfig({ labels: { confirm: 'From host' } })] })
    class WithConfig {
      readonly themed = inject(CckThemedMessageDialog);
    }
    TestBed.configureTestingModule({ providers });
    const fixture = TestBed.createComponent(WithConfig);
    const view = fixture.debugElement.injector.get(Injector);
    fixture.componentInstance.themed.alert({
      title: 'Hi',
      description: 'x',
      tone: 'info',
      injector: view,
    });
    await screen.findByRole('alertdialog');
    expect(document.querySelector('.cck-message-dialog__confirm')?.textContent.trim()).toBe('From host');
    expect(tones()[0]?.confirm).toBe('info');
  });

  it('types: only an Active Color family is a tone', () => {
    const tone: CckMessageDialogTone = 'danger';
    // @ts-expect-error 'nope' is not a tone
    const bad: CckThemedAlertDialogOptions = { title: 'A', description: 'd', tone: 'nope' };
    expect(tone).toBe('danger');
    expect(bad).toBeTruthy();
  });
});

describe('the themed message dialog template form', () => {
  it('draws the tone of each of the three forms, the default and null', async () => {
    const tone = signal<CckMessageDialogTone | null | undefined>('danger');
    @Component({
      imports: [...CckMessageDialogImports, CckMessageDialogTheme],
      template: `
        <ng-template cckAlertDialog title="A" description="d" icon="check" messageDialogTone="success" [open]="true" />
        <ng-template
          cckConfirmDialog
          title="C"
          description="d"
          icon="close"
          [messageDialogTone]="tone()"
          [open]="true"
        />
        <ng-template cckPromptDialog title="P" icon="check" [field]="field" messageDialogTone="info" [open]="true" />
      `,
    })
    class Forms {
      readonly tone = tone;
      readonly field = { type: 'input', label: 'Name' } as const;
    }
    await render(Forms, { providers });
    await vi.waitFor(() => {
      expect(tones()).toHaveLength(3);
    });
    const byTitle = (): Record<string, string | null> =>
      Object.fromEntries(
        [...document.querySelectorAll('cck-message-dialog')].map((root) => [
          root.closest('dialog')?.getAttribute('aria-labelledby')
            ? (document.getElementById(root.closest('dialog')?.getAttribute('aria-labelledby') ?? '')?.textContent ??
              '')
            : '',
          root.querySelector('.cck-message-dialog__confirm')?.getAttribute('data-cck-color') ?? null,
        ]),
      );
    expect(byTitle()).toEqual({ A: 'success', C: 'danger', P: 'info' });
  });

  it('renders the default without the directive input and none for null', async () => {
    @Component({
      imports: [...CckMessageDialogImports, CckMessageDialogTheme],
      template: `
        <ng-template cckConfirmDialog title="D" description="d" icon="close" [open]="true" />
        <ng-template cckConfirmDialog title="N" description="d" icon="close" [messageDialogTone]="null" [open]="true" />
      `,
    })
    class Forms {
      protected readonly shown = true;
    }
    await render(Forms, { providers });
    await vi.waitFor(() => {
      expect(tones()).toHaveLength(2);
    });
    expect(tones()).toEqual([
      { icon: 'brand', confirm: 'brand' },
      { icon: null, confirm: null },
    ]);
  });
});
