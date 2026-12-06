import { Component, ViewContainerRef, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideCckConfig } from '@cocokits/angular-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CCK_DIALOG_CONFIG, provideCckDialogConfig, type CckDialogConfig } from '../index';
import { stubOverlayApis } from './overlay-stubs';
import { ServicePlain, dialogElement, setup } from './service-fixtures';

beforeEach(stubOverlayApis);
afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.removeAttribute('style');
  document.body.innerHTML = '';
});

/** Opens a dialog with the providers and the call's config; reads where the focus goes: `'dialog'` (autofocus on the dialog) or the first tabbable. */
async function focusAfterOpen(providers: unknown[], call?: CckDialogConfig): Promise<'dialog' | 'first-tabbable'> {
  TestBed.configureTestingModule({ providers: providers as never[] });
  const { host } = await setup();
  host.service.open(ServicePlain, call);
  const dialog = await dialogElement();
  return dialog.hasAttribute('autofocus') ? 'dialog' : 'first-tabbable';
}

describe('Dialog config levels', () => {
  const rows: readonly {
    readonly name: string;
    readonly providers: unknown[];
    readonly call?: CckDialogConfig;
    readonly focus: 'dialog' | 'first-tabbable';
  }[] = [
    { name: 'nothing set: the built-in first-tabbable', providers: [], focus: 'first-tabbable' },
    {
      name: 'a provider that sets another key keeps the built-in autoFocus',
      providers: [provideCckDialogConfig({ disableClose: true })],
      focus: 'first-tabbable',
    },
    {
      name: 'the app-wide dialog key',
      providers: [provideCckConfig({ dialog: { autoFocus: 'dialog' } })],
      focus: 'dialog',
    },
    {
      name: 'the provider wins over the app-wide key',
      providers: [
        provideCckConfig({ dialog: { autoFocus: 'dialog' } }),
        provideCckDialogConfig({ autoFocus: 'first-tabbable' }),
      ],
      focus: 'first-tabbable',
    },
    {
      name: 'the call wins over the provider',
      providers: [provideCckDialogConfig({ autoFocus: 'dialog' })],
      call: { autoFocus: 'first-tabbable' },
      focus: 'first-tabbable',
    },
    {
      name: 'a call key set to undefined defers to the provider',
      providers: [provideCckDialogConfig({ autoFocus: 'dialog' })],
      call: { autoFocus: undefined },
      focus: 'dialog',
    },
    {
      name: 'a raw token value is the whole level',
      providers: [{ provide: CCK_DIALOG_CONFIG, useValue: { autoFocus: 'dialog' } }],
      focus: 'dialog',
    },
  ];

  it.each(rows)('$name', async ({ providers, call, focus }) => {
    expect(await focusAfterOpen(providers, call)).toBe(focus);
  });
});

@Component({
  selector: 'sized-host',
  providers: [provideCckDialogConfig({ width: 300 })],
  template: '',
})
class SizedHost {
  readonly viewContainerRef = inject(ViewContainerRef);
}

describe('a service dialog and the template providers', () => {
  it('a provider in the injector of the given viewContainerRef does not size it', async () => {
    const { host } = await setup();
    const sized = TestBed.createComponent(SizedHost);
    host.service.open(ServicePlain, { viewContainerRef: sized.componentInstance.viewContainerRef });
    const dialog = await dialogElement();
    expect(dialog.style.width).toBe('');
  });

  it('the app-wide dialog key still sizes it, through the service', async () => {
    TestBed.configureTestingModule({ providers: [provideCckConfig({ dialog: { width: 300 } })] });
    const { host } = await setup();
    host.service.open(ServicePlain);
    expect((await dialogElement()).style.width).toBe('300px');
  });
});
