import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckPopoverImports } from '../index';
import { stubOverlayApis } from './overlay-stubs';

const imports = [...CckPopoverImports];
const TEXT =
  'CocoKits: a PopoverContent has no accessible name. Add a cckPopoverTitle with text, or an aria-label, or an aria-labelledby that points to an element with text.';
const popover = (content: string): string => `
  <button [cckPopoverTriggerFor]="popover">Open</button>
  <ng-template #popover>${content}</ng-template>`;

describe('the accessible name warning of a PopoverContent', () => {
  beforeEach(stubOverlayApis);
  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function open(content: string) {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render(popover(content), { imports });
    await userEvent.setup().click(screen.getByRole('button', { name: 'Open' }));
    await screen.findByRole('dialog', { hidden: true });
    await new Promise((resolve) => setTimeout(resolve, 20));
    return spy;
  }

  it.each([
    ['a dangling aria-labelledby', '<cck-popover-content aria-labelledby="nowhere">x</cck-popover-content>'],
    ['an empty aria-label', '<cck-popover-content aria-label="">x</cck-popover-content>'],
    ['an empty Title', '<cck-popover-content><h2 cckPopoverTitle></h2></cck-popover-content>'],
  ])('warns with %s', async (_name, content) => {
    expect(await open(content)).toHaveBeenCalledWith(TEXT);
  });

  it('does not warn with a Title that has text', async () => {
    expect(await open('<cck-popover-content><h2 cckPopoverTitle>T</h2></cck-popover-content>')).not.toHaveBeenCalled();
  });
});

describe("the author's own ids on a PopoverContent", () => {
  beforeEach(stubOverlayApis);
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const template = (attributes: string): string => `
    <button [cckPopoverTriggerFor]="content" [open]="true">Open</button>
    <ng-template #content>
      <cck-popover-content ${attributes}>
        <h2 cckPopoverTitle>Title</h2>
        <cck-popover-description>Text</cck-popover-description>
      </cck-popover-content>
    </ng-template>`;
  const references = (): (string | null | undefined)[] => {
    const element = document.querySelector('.cck-popover__content');
    return [element?.getAttribute('aria-labelledby'), element?.getAttribute('aria-describedby')];
  };
  const partIds = (): (string | undefined)[] => [
    document.querySelector('.cck-popover__title')?.id,
    document.querySelector('.cck-popover__description')?.id,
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
