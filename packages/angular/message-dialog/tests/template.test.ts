import { Component, signal } from '@angular/core';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest';
import { stubOverlayApis } from './overlay-stubs';
import { CckMessageDialogImports, type CckConfirmDialog, type MessageDialogField } from '../index';
import { dialogElement, maybePart, must, part, text } from './fixtures';

beforeEach(stubOverlayApis);
afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.removeAttribute('style');
  document.body.innerHTML = '';
});

@Component({
  selector: 'tpl-host',
  imports: [CckMessageDialogImports],
  template: `
    <button id="opener" type="button" (click)="alertOpen.set(true)">Open</button>
    <ng-template
      cckAlertDialog
      title="Saved"
      description="Stored."
      [(open)]="alertOpen"
      (closed)="log('alert', $event)"
    >
      <p id="own">Own content</p>
    </ng-template>
    <ng-template
      cckConfirmDialog
      title="Delete?"
      description="Gone."
      icon="check"
      [open]="confirmOpen()"
      (openChange)="changes.push($event)"
      (closed)="log('confirm', $event)"
    />
    <ng-template
      cckPromptDialog
      title="Rename"
      [field]="field"
      [(open)]="promptOpen"
      (closed)="log('prompt', $event)"
    />
  `,
})
class Host {
  readonly alertOpen = signal(false);
  readonly confirmOpen = signal(false);
  readonly promptOpen = signal(false);
  readonly changes: boolean[] = [];
  readonly answers: string[] = [];
  readonly field: MessageDialogField<unknown> = { type: 'input', label: 'Name', defaultValue: 'a' };
  log(name: string, value: unknown): void {
    this.answers.push(`${name}:${String(value)}`);
  }
}

/** The dialog has left the page and given its answer (`closed` comes after the focus is back). */
const closedDialogs = async (host?: Host, answers = 1): Promise<void> => {
  await vi.waitFor(() => {
    expect(document.querySelector('cck-message-dialog')).toBeNull();
    if (host) expect(host.answers.length).toBeGreaterThanOrEqual(answers);
  });
};

/** Holds the exit animation of the dialog; the returned function ends it. */
const holdExit = (dialog: HTMLElement): (() => void) => {
  let end = (): void => undefined;
  const finished = new Promise<void>((resolve) => {
    end = resolve;
  });
  const effect = { getComputedTiming: () => ({ endTime: 100 }) };
  dialog.getAnimations = () => [
    { animationName: 'exit', playState: 'running', effect, finished } as unknown as Animation,
  ];
  return () => {
    dialog.getAnimations = () => [];
    end();
  };
};

describe('the template dialogs', () => {
  it('open shows and hides the alert, and own content comes after the description', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    expect(document.querySelector('cck-message-dialog')).toBeNull();
    host.alertOpen.set(true);
    const dialog = await dialogElement();
    expect(text('.cck-dialog__title')).toBe('Saved');
    const order = [...dialog.querySelectorAll('.cck-dialog__description, #own')].map(
      (node) => node.id || node.className,
    );
    expect(order).toEqual([expect.stringContaining('description'), 'own']);
    expect(must(dialog.querySelector('cck-message-dialog')).getAttribute('data-type')).toBe('alert');
    host.alertOpen.set(false);
    await closedDialogs();
  });

  it('the confirm press closes it once: the state follows and closed carries the answer', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.alertOpen.set(true);
    await dialogElement();
    await userEvent.setup().click(part('confirm'));
    await closedDialogs(host);
    expect(host.alertOpen()).toBe(false);
    expect(host.answers).toEqual(['alert:undefined']);
  });

  it('the confirm template: an icon, Cancel gives false and does not emit openChange for a parent change', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.confirmOpen.set(true);
    await dialogElement();
    expect(maybePart('icon')).not.toBeNull();
    await userEvent.setup().click(part('cancel'));
    await closedDialogs(host);
    expect(host.answers).toEqual(['confirm:false']);
    // The parent changed `open` to true; the dialog closing itself reports false once.
    expect(host.changes).toEqual([false]);
  });

  it('the prompt template: closed carries the value', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.promptOpen.set(true);
    await dialogElement();
    await userEvent.setup().click(part('confirm'));
    await closedDialogs(host);
    expect(host.answers).toEqual(['prompt:a']);
    expect(host.promptOpen()).toBe(false);
  });

  it('setting open to false from outside closes it, and closed carries no answer', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.promptOpen.set(true);
    await dialogElement();
    host.promptOpen.set(false);
    await closedDialogs(host);
    expect(host.answers).toEqual(['prompt:undefined']);
    host.alertOpen.set(true);
    await dialogElement();
    host.alertOpen.set(false);
    await closedDialogs(host, 2);
    expect(host.answers).toEqual(['prompt:undefined', 'alert:undefined']);
  });

  it('a confirm closed from outside gives false', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.confirmOpen.set(true);
    await dialogElement();
    host.confirmOpen.set(false);
    await closedDialogs(host);
    expect(host.answers).toEqual(['confirm:false']);
  });

  it('opens again after it closed', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    for (let round = 0; round < 2; round++) {
      host.alertOpen.set(true);
      await dialogElement();
      await userEvent.setup().click(part('confirm'));
      await closedDialogs(host, round + 1);
    }
    expect(host.answers).toEqual(['alert:undefined', 'alert:undefined']);
  });
});

@Component({
  selector: 'live-host',
  imports: [CckMessageDialogImports],
  template: `
    <ng-template
      cckPromptDialog
      [title]="title()"
      [description]="description()"
      [confirmText]="confirmText()"
      [cancelText]="cancelText()"
      [icon]="icon()"
      [closable]="closable()"
      [field]="field()"
      [open]="true"
    />
  `,
})
class LiveHost {
  readonly title = signal('Rename');
  readonly description = signal<string | undefined>(undefined);
  readonly confirmText = signal('Save');
  readonly cancelText = signal('Back');
  readonly icon = signal<string | undefined>(undefined);
  readonly closable = signal(false);
  readonly field = signal<MessageDialogField<unknown>>({ type: 'input', label: 'Name', defaultValue: 'a' });
}

describe('an open template dialog', () => {
  it('shows the current inputs', async () => {
    const { fixture } = await render(LiveHost);
    const host = fixture.componentInstance;
    await dialogElement();
    expect(part('confirm').textContent.trim()).toBe('Save');
    host.title.set('Move');
    host.description.set('Pick a place.');
    host.confirmText.set('Apply');
    host.cancelText.set('Stop');
    host.icon.set('check');
    host.closable.set(true);
    host.field.set({ type: 'input', label: 'Folder' });
    await vi.waitFor(() => {
      expect(part('confirm').textContent.trim()).toBe('Apply');
    });
    expect(part('cancel').textContent.trim()).toBe('Stop');
    expect(text('.cck-dialog__title')).toBe('Move');
    expect(text('.cck-dialog__description')).toBe('Pick a place.');
    expect(maybePart('icon')).not.toBeNull();
    expect(document.querySelector('.cck-dialog__close')).not.toBeNull();
    expect(text('.cck-message-dialog__field label')).toBe('Folder');
  });
});

@Component({
  selector: 'leaving-host',
  imports: [CckMessageDialogImports],
  template: `
    @if (shown()) {
      <ng-template
        cckConfirmDialog
        title="Delete?"
        description="Gone."
        [(open)]="open"
        (closed)="answers.push($event)"
      />
    }
  `,
})
class LeavingHost {
  readonly shown = signal(true);
  readonly open = signal(true);
  readonly answers: (boolean | undefined)[] = [];
}

describe('a template dialog that leaves the page', () => {
  it('reports the answer of a close without an answer once, when it leaves while open', async () => {
    const { fixture } = await render(LeavingHost);
    const host = fixture.componentInstance;
    await dialogElement();
    expect(host.answers).toEqual([]);
    host.shown.set(false);
    await fixture.whenStable();
    await closedDialogs();
    expect(host.answers).toEqual([false]);
  });

  it('reports the given answer once, when it leaves during the exit', async () => {
    const { fixture } = await render(LeavingHost);
    const host = fixture.componentInstance;
    const exit = holdExit(await dialogElement());
    await userEvent.setup().click(part('confirm'));
    expect(host.answers).toEqual([]);
    host.shown.set(false);
    await fixture.whenStable();
    exit();
    await closedDialogs();
    expect(host.answers).toEqual([true]);
  });

  it('reports nothing when it leaves while closed', async () => {
    const { fixture } = await render(LeavingHost);
    const host = fixture.componentInstance;
    await dialogElement();
    await userEvent.setup().click(part('cancel'));
    await vi.waitFor(() => {
      expect(host.answers).toEqual([false]);
    });
    host.shown.set(false);
    await fixture.whenStable();
    expect(host.answers).toEqual([false]);
  });
});

describe('the open state during the exit', () => {
  it('is false as soon as the close begins, and closed comes after the dialog has left', async () => {
    const { fixture } = await render(LeavingHost);
    const host = fixture.componentInstance;
    const exit = holdExit(await dialogElement());
    await userEvent.setup().click(part('confirm'));
    expect(host.open()).toBe(false);
    expect(document.querySelector('cck-message-dialog')).not.toBeNull();
    expect(host.answers).toEqual([]);
    exit();
    await vi.waitFor(() => {
      expect(host.answers).toEqual([true]);
    });
    expect(document.querySelector('cck-message-dialog')).toBeNull();
  });

  it('opens again after the exit, when the parent sets open to true during it', async () => {
    const { fixture } = await render(LeavingHost);
    const host = fixture.componentInstance;
    const first = await dialogElement();
    const exit = holdExit(first);
    await userEvent.setup().click(part('confirm'));
    host.open.set(true);
    await fixture.whenStable();
    exit();
    await vi.waitFor(() => {
      expect(host.answers).toEqual([true]);
    });
    expect(await dialogElement()).not.toBe(first);
    expect(host.open()).toBe(true);
    await userEvent.setup().click(part('cancel'));
    await vi.waitFor(() => {
      expect(host.answers).toEqual([true, false]);
    });
    expect(host.open()).toBe(false);
  });
});

@Component({
  selector: 'asking-host',
  imports: [CckMessageDialogImports],
  template: `
    <ng-template cckPromptDialog title="Ask" [field]="field" [(open)]="open" (closed)="answers.push($event)" />
  `,
})
class AskingHost {
  readonly open = signal(true);
  readonly answers: unknown[] = [];
  readonly field: MessageDialogField<unknown> = {
    type: 'autocomplete',
    label: 'People',
    multiple: true,
    options: [{ value: 'a', label: 'Ada' }],
    defaultValue: ['a'],
  };
}

describe('a prompt with chips that the parent opens again during the exit', () => {
  it('starts from the start value, with an empty text box that has the focus', async () => {
    const { fixture } = await render(AskingHost);
    const host = fixture.componentInstance;
    const box = (): HTMLInputElement => must(document.querySelector('input[role="combobox"]'));
    const first = await dialogElement();
    const exit = holdExit(first);
    await userEvent.type(box(), 'Zoe');
    await userEvent.click(part('cancel'));
    host.open.set(true);
    await fixture.whenStable();
    exit();
    await vi.waitFor(() => {
      expect(host.answers).toEqual([undefined]);
    });
    expect(await dialogElement()).not.toBe(first);
    expect(box().value).toBe('');
    await vi.waitFor(() => {
      expect(document.activeElement).toBe(box());
    });
    await userEvent.click(part('confirm'));
    await vi.waitFor(() => {
      expect(host.answers).toEqual([undefined, ['a']]);
    });
  });
});

describe('type safety', () => {
  it('closed of a Confirm carries a boolean, never undefined', () => {
    expectTypeOf<Parameters<CckConfirmDialog['closed']['emit']>[0]>().toEqualTypeOf<boolean>();
  });

  it('requires a description on the Alert and the Confirm, not on the Prompt', () => {
    // The checks run in `typecheck` (the spec project includes this file): see the calls below.
    const calls = {
      // @ts-expect-error an Alert needs a description
      alert: (d: import('../index').CckMessageDialog) => d.alert({ title: 'x' }),
      // @ts-expect-error a Confirm needs a description
      confirm: (d: import('../index').CckMessageDialog) => d.confirm({ title: 'x' }),
      prompt: (d: import('../index').CckMessageDialog) =>
        d.prompt({ title: 'x', field: { type: 'checkbox', label: 'a' } }),
      // @ts-expect-error `tone` is a theme option, not a base option
      tone: (d: import('../index').CckMessageDialog) => d.confirm({ title: 'x', description: 'y', tone: 'danger' }),
    };
    expect(Object.keys(calls)).toHaveLength(4);
  });
});
