import { Component, Injector, ViewContainerRef, inject, input, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { provideCckIcons, provideCckTheme } from '@cocokits/angular-core';
import { CckDialog, CckDialogImports } from '@cocokits/angular/dialog';
import { CckMessageDialog } from '@cocokits/angular/message-dialog';
import { cocokitsThemeConfig, cocokitsThemeIcons } from '@cocokits/theme-cocokits';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckDialogTheme, provideCckDialogThemeOptions, type CckDialogThemeOptions } from '../src/index';
import { providers } from './helpers';

/** jsdom has no Popover API and no modal dialog: the stubs show a popover and mark a modal dialog as open. */
function stubOverlayApis(): void {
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
  };
  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
    this.removeAttribute('open');
    this.removeAttribute('data-modal');
    this.dispatchEvent(new Event('close'));
  };
}

type Value = string | boolean | null | undefined;
type OptionName = keyof CckDialogThemeOptions;
type Options = Partial<Record<OptionName, Value>>;

/** The part each option is drawn on, and the values of the value table for it. */
const OPTIONS: Record<
  OptionName,
  {
    readonly part: string;
    readonly attr: string;
    readonly own: Value;
    readonly override: Value;
    readonly fallback: Value;
  }
> = {
  size: { part: '.cck-dialog__content', attr: 'data-size', own: 'sm', override: 'lg', fallback: 'md' },
  placement: {
    part: '.cck-dialog__content',
    attr: 'data-placement',
    own: 'end',
    override: 'start',
    fallback: 'center',
  },
  headerDivider: {
    part: '.cck-dialog__header',
    attr: 'data-header-divider',
    own: true,
    override: true,
    fallback: false,
  },
  footerDivider: {
    part: '.cck-dialog__footer',
    attr: 'data-footer-divider',
    own: true,
    override: true,
    fallback: false,
  },
};
const NAMES = Object.keys(OPTIONS) as OptionName[];

/** What an attribute reads for a value: a boolean option shows an empty attribute when on, none when off. */
function expected(value: Value): string | null {
  if (value === null || value === false || value === undefined) return null;
  return value === true ? '' : value;
}

const overrideProviders = (options: Options): unknown[] => [
  provideCckTheme(cocokitsThemeConfig, { dialog: options as never }),
  provideCckIcons({ icons: cocokitsThemeIcons }),
];

/** Whether the element has any of the attributes. */
const has = (element: Element | null | undefined, ...names: string[]): boolean =>
  names.some((name) => element?.hasAttribute(name) === true);

const read = async (dialog?: string): Promise<Record<OptionName, string | null>> => {
  const content = await screen.findByRole('dialog', dialog ? { name: dialog } : {});
  const out = {} as Record<OptionName, string | null>;
  for (const name of NAMES) {
    const { part, attr } = OPTIONS[name];
    const element = content.matches(part) ? content : content.querySelector(part);
    out[name] = element?.getAttribute(attr) ?? null;
  }
  return out;
};

@Component({
  imports: [...CckDialogImports, CckDialogTheme],
  template: `
    <button
      [cckDialogTriggerFor]="panel"
      [dialogSize]="$any(own().size)"
      [dialogPlacement]="$any(own().placement)"
      [dialogHeaderDivider]="$any(own().headerDivider)"
      [dialogFooterDivider]="$any(own().footerDivider)"
      type="button"
    >
      Open
    </button>
    <ng-template #panel>
      <dialog cckDialogContent aria-label="Panel">
        <cck-dialog-header><h2 cckDialogTitle>Panel</h2></cck-dialog-header>
        <cck-dialog-body>Body</cck-dialog-body>
        <cck-dialog-footer><button cckDialogClose type="button">Done</button></cck-dialog-footer>
      </dialog>
    </ng-template>
  `,
})
class TemplateHost {
  readonly own = signal<Options>({});
}

describe('the Dialog theme options in a template dialog (value table, rows 1 to 5 and 11)', () => {
  beforeEach(stubOverlayApis);
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const open = async (own: Options, override: Options | null) => {
    const result = await render(TemplateHost, {
      providers: override ? overrideProviders(override) : [],
      componentProperties: { own: signal(own) },
    } as never);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Open' }));
    return result;
  };

  it('row 1: shows size md, placement center and no divider attribute by default', async () => {
    await open({}, {});
    expect(await read()).toEqual({ size: 'md', placement: 'center', headerDivider: null, footerDivider: null });
  });

  it.each(NAMES)('%s: row 2, the own value over the override', async (name) => {
    const { own, override } = OPTIONS[name];
    await open({ [name]: own }, { [name]: override });
    expect((await read())[name]).toBe(expected(own));
  });

  it.each(NAMES)('%s: row 3, the override alone', async (name) => {
    await open({}, { [name]: OPTIONS[name].override });
    expect((await read())[name]).toBe(expected(OPTIONS[name].override));
  });

  it.each(NAMES)('%s: row 4, null removes the attribute', async (name) => {
    await open({ [name]: null }, { [name]: OPTIONS[name].override });
    expect((await read())[name]).toBeNull();
  });

  it('row 5: a change of the own value updates the open dialog', async () => {
    const result = await open({ placement: 'end' }, {});
    expect((await read()).placement).toBe('end');
    result.fixture.componentInstance.own.set({ placement: 'top' });
    await result.fixture.whenStable();
    expect((await read()).placement).toBe('top');
  });

  it('puts every option on its own part only, and none on the trigger', async () => {
    await open({ size: 'sm', placement: 'end', headerDivider: true, footerDivider: true }, {});
    const content = await screen.findByRole('dialog');
    const header = content.querySelector('.cck-dialog__header');
    const footer = content.querySelector('.cck-dialog__footer');
    const trigger = screen.getByRole('button', { name: 'Open' });
    expect(has(content, 'data-header-divider', 'data-footer-divider')).toBe(false);
    expect(has(header, 'data-placement', 'data-footer-divider')).toBe(false);
    expect(has(footer, 'data-placement', 'data-header-divider')).toBe(false);
    for (const attr of ['data-placement', 'data-header-divider', 'data-footer-divider']) {
      expect(trigger.hasAttribute(attr), attr).toBe(false);
    }
    for (const attr of ['dialogplacement', 'dialogheaderdivider', 'dialogfooterdivider', 'dialogsize']) {
      expect(trigger.hasAttribute(attr), attr).toBe(false);
    }
  });

  it('reads a bare dialogHeaderDivider attribute as true', async () => {
    await render(
      `<button [cckDialogTriggerFor]="panel" dialogHeaderDivider dialogPlacement="bottom" type="button">Open</button>
       <ng-template #panel>
         <dialog cckDialogContent aria-label="Panel"><cck-dialog-header>H</cck-dialog-header></dialog>
       </ng-template>`,
      { imports: [...CckDialogImports, CckDialogTheme], providers },
    );
    await userEvent.setup().click(screen.getByRole('button', { name: 'Open' }));
    expect(await read()).toMatchObject({ placement: 'bottom', headerDivider: '' });
  });

  it('works on the ng-template of a dialog without a trigger', async () => {
    await render(
      `<ng-template cckDialog [open]="true" dialogPlacement="end" dialogFooterDivider>
         <dialog cckDialogContent aria-label="Panel"><cck-dialog-footer>F</cck-dialog-footer></dialog>
       </ng-template>`,
      { imports: [...CckDialogImports, CckDialogTheme], providers },
    );
    expect(await read()).toMatchObject({ placement: 'end', footerDivider: '' });
  });

  it('size full: dialogSize="full" gives data-size="full" on the content only', async () => {
    await open({ size: 'full' }, {});
    const content = await screen.findByRole('dialog');
    expect(content.getAttribute('data-size')).toBe('full');
    expect(content.querySelectorAll('[data-size]:not(.cck-dialog__content)').length, 'no other part').toBe(0);
    expect(screen.getByRole('button', { name: 'Open' }).hasAttribute('data-size')).toBe(false);
  });

  it('row 11: renders no theme attribute without a theme provider', async () => {
    await open({ placement: 'end', headerDivider: true }, null);
    expect(await read()).toEqual({ size: null, placement: null, headerDivider: null, footerDivider: null });
  });

  it('row 13: a provideCckDialogThemeOptions around the template dialog does not reach it', async () => {
    @Component({
      imports: [...CckDialogImports, CckDialogTheme],
      providers: [provideCckDialogThemeOptions({ size: 'lg', placement: 'bottom' })],
      template: `
        <button [cckDialogTriggerFor]="panel" dialogPlacement="end" dialogSize="sm" type="button">Open</button>
        <ng-template #panel
          ><dialog cckDialogContent aria-label="Panel">{{ text }}</dialog></ng-template
        >
      `,
    })
    class Around {
      protected readonly text = 'Around';
    }
    await render(Around, { providers });
    await userEvent.setup().click(screen.getByRole('button', { name: 'Open' }));
    expect(await read()).toMatchObject({ size: 'sm', placement: 'end' });
  });
});

@Component({
  imports: [...CckDialogImports],
  template: `
    <cck-dialog-header><h2 cckDialogTitle>Panel</h2></cck-dialog-header>
    <cck-dialog-body>{{ text }}</cck-dialog-body>
    <cck-dialog-footer><button cckDialogClose type="button">Done</button></cck-dialog-footer>
  `,
})
class ServiceBody {
  protected readonly text = 'Body';
}

@Component({ template: `<button type="button" (click)="open()">Open</button>` })
class RootOpener {
  private readonly service = inject(CckDialog);
  private readonly injector = inject(Injector);
  callOptions: CckDialogThemeOptions | undefined;
  open(): void {
    this.service.open(ServiceBody, {
      ariaLabel: 'Panel',
      ...(this.callOptions
        ? {
            injector: Injector.create({
              providers: [provideCckDialogThemeOptions(this.callOptions)],
              parent: this.injector,
            }),
          }
        : {}),
    });
  }
}

@Component({
  template: `<button type="button" (click)="open()">Open</button>`,
  providers: [
    CckDialog,
    provideCckDialogThemeOptions({ size: 'sm', placement: 'end', headerDivider: true, footerDivider: true }),
  ],
})
class ComponentOpener extends RootOpener {}

describe('provideCckDialogThemeOptions for a dialog the service opens (value table, rows 6 to 10 and 12)', () => {
  beforeEach(stubOverlayApis);
  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.removeAttribute('style');
  });

  const routes = [{ path: '**', children: [] }];
  const openService = async (
    host: typeof RootOpener,
    override: Options,
    call?: CckDialogThemeOptions,
  ): Promise<void> => {
    const result = await render(host, { providers: overrideProviders(override), routes } as never);
    result.fixture.componentInstance.callOptions = call;
    await userEvent.setup().click(screen.getByRole('button', { name: 'Open' }));
  };

  it('row 6: no provider shows the defaults', async () => {
    await openService(RootOpener, {});
    expect(await read()).toEqual({ size: 'md', placement: 'center', headerDivider: null, footerDivider: null });
  });

  it('row 7: a provider in the injector of the call wins over the override, for all four options', async () => {
    await openService(
      RootOpener,
      { size: 'lg', placement: 'start' },
      { size: 'sm', placement: 'end', headerDivider: true, footerDivider: true },
    );
    expect(await read()).toEqual({ size: 'sm', placement: 'end', headerDivider: '', footerDivider: '' });
  });

  it('row 8: a provider beside a component-provided CckDialog wins over the override', async () => {
    await openService(ComponentOpener, { size: 'lg', placement: 'start' });
    expect(await read()).toEqual({ size: 'sm', placement: 'end', headerDivider: '', footerDivider: '' });
  });

  it('row 9: the override alone', async () => {
    await openService(RootOpener, { placement: 'start', headerDivider: true });
    expect(await read()).toEqual({ size: 'md', placement: 'start', headerDivider: '', footerDivider: null });
  });

  it('row 10: null removes the attribute', async () => {
    await openService(RootOpener, { placement: 'start', size: 'lg' }, { placement: null, size: null });
    expect(await read()).toMatchObject({ size: null, placement: null });
  });

  it('size full: provideCckDialogThemeOptions({ size: "full" }) gives data-size="full" on the content only', async () => {
    await openService(RootOpener, {}, { size: 'full' });
    const content = await screen.findByRole('dialog');
    expect(content.getAttribute('data-size')).toBe('full');
    expect(content.querySelectorAll('[data-size]:not(.cck-dialog__content)').length, 'no other part').toBe(0);
  });

  it('treats a key with undefined as the key left out', async () => {
    await openService(RootOpener, { placement: 'start' }, { placement: undefined, size: 'sm' });
    expect(await read()).toMatchObject({ size: 'sm', placement: 'start' });
  });

  it('row 12: the nearest provider is the whole own level, never one further up', async () => {
    await openService(ComponentOpener, { size: 'lg' }, { placement: 'top' });
    expect(await read()).toEqual({ size: 'lg', placement: 'top', headerDivider: null, footerDivider: null });
  });
});

type Via = 'viewContainerRef' | 'injector' | 'neither' | 'options' | 'confirm';

const OPENER = `<button type="button" (click)="open()">Nested</button>`;

@Component({ selector: 'cck-test-opener', template: OPENER })
class NestedOpener {
  private readonly service = inject(CckDialog);
  private readonly messages = inject(CckMessageDialog);
  private readonly viewContainerRef = inject(ViewContainerRef);
  private readonly injector = inject(Injector);
  readonly via = input<Via>('viewContainerRef');
  open(): void {
    const via = this.via();
    const { viewContainerRef, injector } = this;
    if (via === 'confirm') {
      this.messages.confirm({ title: 'Delete', description: 'Sure?', viewContainerRef });
      return;
    }
    const top = [provideCckDialogThemeOptions({ placement: 'top' })];
    this.service.open(ServiceBody, {
      ariaLabel: 'Panel',
      ...(via === 'viewContainerRef' ? { viewContainerRef } : {}),
      ...(via === 'injector' ? { injector } : {}),
      ...(via === 'options' ? { injector: Injector.create({ providers: top, parent: injector }) } : {}),
    });
  }
}

@Component({ selector: 'cck-test-own-service-opener', providers: [CckDialog], template: OPENER })
class OwnServiceOpener extends NestedOpener {}

const OWN = 'dialogPlacement="end" dialogSize="sm" dialogHeaderDivider dialogFooterDivider';
const panel = (name: string, content: string): string => `
  <dialog cckDialogContent aria-label="${name}">
    <cck-dialog-header>H</cck-dialog-header>${content}<cck-dialog-footer>F</cck-dialog-footer>
  </dialog>`;
const templateDialog = (name: string, content: string): string =>
  `<ng-template cckDialog [open]="true" ${OWN}>${panel(name, content)}</ng-template>`;
const opener = (via: Via): string => `<cck-test-opener via="${via}" />`;

const OUTER = { size: 'sm', placement: 'end', headerDivider: '', footerDivider: '' };
const DEFAULTS = { size: 'md', placement: 'center', headerDivider: null, footerDivider: null };

describe('a service dialog opened from inside a template dialog takes none of its options', () => {
  beforeEach(stubOverlayApis);
  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.removeAttribute('style');
  });

  const imports = [...CckDialogImports, CckDialogTheme, NestedOpener, OwnServiceOpener];
  const press = (name: string): Promise<void> => userEvent.setup().click(screen.getByRole('button', { name }));
  const openNested = async (template: string, override: Options = {}): Promise<void> => {
    await render(template, { imports, providers: overrideProviders(override), routes: [] } as never);
    await press('Nested');
  };

  it.each([
    ['(1) the viewContainerRef of the opener', opener('viewContainerRef'), {}, DEFAULTS],
    ['(2) the injector of the opener', opener('injector'), {}, DEFAULTS],
    ['(3) a CckDialog of the opener and no injector', '<cck-test-own-service-opener via="neither" />', {}, DEFAULTS],
    ['(4) options in the injector of the call', opener('options'), {}, { ...DEFAULTS, placement: 'top' }],
    [
      '(7) a theme provider override',
      opener('viewContainerRef'),
      { placement: 'start' },
      { ...DEFAULTS, placement: 'start' },
    ],
  ])('%s', async (_case, content, override, service) => {
    await openNested(templateDialog('Outer', content), override);
    expect(await read('Panel')).toEqual(service);
    expect(await read('Outer')).toEqual(OUTER);
  });

  it('(5) takes a provideCckDialogThemeOptions outside the template dialog', async () => {
    @Component({
      imports,
      providers: [provideCckDialogThemeOptions({ placement: 'bottom' })],
      template: templateDialog('Outer', `${opener('viewContainerRef')}<p>{{ text }}</p>`),
    })
    class Around {
      protected readonly text = 'Around';
    }
    await render(Around, { providers });
    await press('Nested');
    expect(await read('Panel')).toEqual({ ...DEFAULTS, placement: 'bottom' });
    expect(await read('Outer')).toEqual(OUTER);
  });

  it('(6) skips two nested template dialogs', async () => {
    await openNested(templateDialog('Outer', templateDialog('Inner', opener('viewContainerRef'))));
    expect(await read('Panel')).toEqual(DEFAULTS);
    expect(await read('Inner')).toEqual(OUTER);
    expect(await read('Outer')).toEqual(OUTER);
  });

  it('(8) a confirm dialog of CckMessageDialog is centered', async () => {
    await openNested(templateDialog('Outer', opener('confirm')));
    const confirm = await screen.findByRole('alertdialog');
    expect(confirm.getAttribute('data-placement')).toBe('center');
    expect(await read('Outer')).toEqual(OUTER);
  });

  it.each(['viewContainerRef', 'injector'] as const)('(9) a dialog of a trigger does not leak, by %s', async (via) => {
    const template = `<button [cckDialogTriggerFor]="content" ${OWN} type="button">Open</button>
      <ng-template #content>${panel('Outer', opener(via))}</ng-template>`;
    await render(template, { imports, providers: overrideProviders({}) } as never);
    await press('Open');
    await press('Nested');
    expect(await read('Panel')).toEqual(DEFAULTS);
    expect(await read('Outer')).toEqual(OUTER);
  });
});
