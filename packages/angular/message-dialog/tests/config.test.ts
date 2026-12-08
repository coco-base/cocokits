import { Component, Injector, ViewContainerRef, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { provideCckConfig } from '@cocokits/angular-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubOverlayApis } from './overlay-stubs';
import { CckMessageDialog, CckMessageDialogImports, provideCckMessageDialogConfig } from '../index';
import { dialogElement, maybePart, must, part, text } from './fixtures';

beforeEach(stubOverlayApis);
afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.removeAttribute('style');
  document.body.innerHTML = '';
});

const component = provideCckMessageDialogConfig({
  closable: true,
  labels: { confirm: 'Component yes', cancel: 'Component no', close: 'Component shut', required: 'Component fill' },
});

@Component({
  selector: 'cfg-host',
  imports: [CckMessageDialogImports],
  providers: [component],
  template: `<button id="opener">Open</button>
    <ng-template cckConfirmDialog title="T" description="D" [(open)]="open" />`,
})
class Own {
  readonly service = inject(CckMessageDialog);
  readonly injector = inject(Injector);
  readonly viewContainerRef = inject(ViewContainerRef);
  readonly open = signal(false);
}

@Component({
  selector: 'cfg-host-service',
  providers: [component, CckMessageDialog],
  template: `<button id="opener">Open</button>`,
})
class OwnService {
  readonly service = inject(CckMessageDialog);
}

const app = provideCckConfig({
  messageDialog: {
    closable: false,
    labels: { confirm: 'App yes', cancel: 'App no', close: 'App shut', required: 'App fill' },
  },
});
const confirmOptions = { title: 'T', description: 'D' };

async function shown(): Promise<{ confirm: string; cancel: string; close: string | null }> {
  await dialogElement();
  return {
    confirm: part('confirm').textContent.trim(),
    cancel: part('cancel').textContent.trim(),
    close: document.querySelector('.cck-dialog__close')?.getAttribute('aria-label') ?? null,
  };
}

const defaults = { confirm: 'OK', cancel: 'Cancel', close: null };
const appLevel = { confirm: 'App yes', cancel: 'App no', close: null };
const componentLevel = { confirm: 'Component yes', cancel: 'Component no', close: 'Component shut' };

describe('the config is read where the dialog is rendered', () => {
  it('uses the built-in defaults', async () => {
    const { fixture } = await render(Own);
    fixture.componentInstance.service.confirm(confirmOptions);
    expect(await shown()).toEqual(defaults);
  });

  it('uses the app-wide key, and the root service does not see the component provider', async () => {
    TestBed.configureTestingModule({ providers: [app] });
    const { fixture } = await render(Own);
    fixture.componentInstance.service.confirm(confirmOptions);
    expect(await shown()).toEqual(appLevel);
  });

  it.each([
    { name: 'the injector of the call', pass: (host: Own) => ({ injector: host.injector }) },
    { name: 'the view container of the call', pass: (host: Own) => ({ viewContainerRef: host.viewContainerRef }) },
  ])('uses the component provider through $name', async ({ pass }) => {
    TestBed.configureTestingModule({ providers: [app] });
    const { fixture } = await render(Own);
    fixture.componentInstance.service.confirm({ ...confirmOptions, ...pass(fixture.componentInstance) });
    expect(await shown()).toEqual(componentLevel);
  });

  it('uses the component provider when the component provides the service too', async () => {
    TestBed.configureTestingModule({ providers: [app] });
    const { fixture } = await render(OwnService);
    fixture.componentInstance.service.confirm(confirmOptions);
    expect(await shown()).toEqual(componentLevel);
  });

  it('a template dialog uses the providers around the template', async () => {
    TestBed.configureTestingModule({ providers: [app] });
    const { fixture } = await render(Own);
    fixture.componentInstance.open.set(true);
    expect(await shown()).toEqual(componentLevel);
  });

  it('the text of the call wins over every level', async () => {
    const { fixture } = await render(Own);
    fixture.componentInstance.service.confirm({
      ...confirmOptions,
      confirmText: 'Mine',
      cancelText: 'Not mine',
      injector: fixture.componentInstance.injector,
      closable: false,
    });
    expect(await shown()).toEqual({ confirm: 'Mine', cancel: 'Not mine', close: null });
  });

  it('a label you leave out keeps its default', async () => {
    TestBed.configureTestingModule({
      providers: [provideCckConfig({ messageDialog: { labels: { confirm: 'Yes' } } })],
    });
    const { fixture } = await render(Own);
    fixture.componentInstance.service.confirm(confirmOptions);
    expect(await shown()).toEqual({ confirm: 'Yes', cancel: 'Cancel', close: null });
  });

  it('labels.required is the error of an empty required field', async () => {
    TestBed.configureTestingModule({ providers: [app] });
    const { fixture } = await render(Own);
    fixture.componentInstance.service.prompt({
      title: 'T',
      field: { type: 'input', label: 'Name', required: true },
      injector: fixture.componentInstance.injector,
    });
    await dialogElement();
    await userEvent.setup().click(part('confirm'));
    await vi.waitFor(() => {
      expect(text('cck-field-error')).toBe('Component fill');
    });
    expect(maybePart('field')).not.toBeNull();
    expect(must(document.querySelector('cck-field-error'))).toBeTruthy();
  });

  it('has typed keys', () => {
    // @ts-expect-error `labelz` is not a key of the messageDialog config
    expect(provideCckConfig({ messageDialog: { labelz: {} } })).toBeDefined();
    // @ts-expect-error `closable` is a boolean
    expect(provideCckConfig({ messageDialog: { closable: 'yes' } })).toBeDefined();
  });
});
