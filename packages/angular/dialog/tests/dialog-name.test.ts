import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckDialogImports } from '../index';
import { stubOverlayApis } from './overlay-stubs';

const imports = [...CckDialogImports];
const TEXT =
  'CocoKits: a DialogContent has no accessible name. Add a cckDialogTitle with text, or an aria-label, or an aria-labelledby that points to an element with text.';
const dialog = (content: string): string => `
  <button [cckDialogTriggerFor]="dialog">Open</button>
  <ng-template #dialog>${content}</ng-template>`;

describe('the accessible name warning of a DialogContent', () => {
  beforeEach(stubOverlayApis);
  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function open(content: string) {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render(dialog(content), { imports });
    await userEvent.setup().click(screen.getByRole('button', { name: 'Open' }));
    await screen.findByRole('dialog', { hidden: true });
    await new Promise((resolve) => setTimeout(resolve, 20));
    return spy;
  }

  it.each([
    ['a dangling aria-labelledby', '<dialog cckDialogContent aria-labelledby="nowhere">x</dialog>'],
    ['an empty aria-label', '<dialog cckDialogContent aria-label="">x</dialog>'],
    ['an empty Title', '<dialog cckDialogContent><h2 cckDialogTitle></h2></dialog>'],
  ])('warns with %s', async (_name, content) => {
    expect(await open(content)).toHaveBeenCalledWith(TEXT);
  });

  it('does not warn with a Title that has text', async () => {
    expect(await open('<dialog cckDialogContent><h2 cckDialogTitle>T</h2></dialog>')).not.toHaveBeenCalled();
  });
});

describe("the author's own ids on a DialogContent", () => {
  beforeEach(stubOverlayApis);
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const template = (attributes: string): string => `
    <button [cckDialogTriggerFor]="content" [open]="true">Open</button>
    <ng-template #content>
      <dialog cckDialogContent ${attributes}>
        <h2 cckDialogTitle>Title</h2>
        <cck-dialog-description>Text</cck-dialog-description>
      </dialog>
    </ng-template>`;
  const references = (): (string | null | undefined)[] => {
    const element = document.querySelector('.cck-dialog__content');
    return [element?.getAttribute('aria-labelledby'), element?.getAttribute('aria-describedby')];
  };
  const partIds = (): (string | undefined)[] => [
    document.querySelector('.cck-dialog__title')?.id,
    document.querySelector('.cck-dialog__description')?.id,
  ];

  it('win over the Title and the Description when written', async () => {
    await render(template('aria-labelledby="name" aria-describedby="text"'), { imports });
    await screen.findByRole('dialog');
    expect(references()).toEqual(['name', 'text']);
  });

  it('count as not given when written empty', async () => {
    await render(template('aria-labelledby="" aria-describedby=""'), { imports });
    await screen.findByRole('dialog');
    expect(references()).toEqual(partIds());
  });

  it('are followed when bound, and the parts are used again without them', async () => {
    const { rerender } = await render(template('[aria-labelledby]="own" [aria-describedby]="own"'), {
      imports,
      componentProperties: { own: undefined as string | null | undefined },
    });
    await screen.findByRole('dialog');
    expect(references()).toEqual(partIds());
    for (const own of ['name', 'changed']) {
      await rerender({ componentProperties: { own } });
      expect(references()).toEqual([own, own]);
    }
    for (const own of [undefined, 'again', null, 'again', '']) {
      await rerender({ componentProperties: { own } });
      expect(references()).toEqual(own ? [own, own] : partIds());
    }
  });

  it('keep the Title in front of an aria-label', async () => {
    await render(template('aria-label="Label"'), { imports });
    const element = await screen.findByRole('dialog', { name: 'Title' });
    expect(element.getAttribute('aria-label')).toBe('Label');
    expect(references()).toEqual(partIds());
  });
});
