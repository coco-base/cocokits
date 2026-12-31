import { signal } from '@angular/core';
import { provideCckConfig } from '@cocokits/angular-core';
import { render, screen } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CCK_POPOVER_CONFIG, CckPopoverImports, provideCckPopoverConfig, type CckPopoverConfig } from '../index';
import { stubOverlayApis } from './overlay-stubs';

const imports = [...CckPopoverImports];
const provided = [{ provide: CCK_POPOVER_CONFIG, useValue: { side: 'top', align: 'start' } }];

function template(attrs: string): string {
  return `
    <button [cckPopoverTriggerFor]="popover" [open]="true">Open</button>
    <ng-template #popover><cck-popover-content aria-label="Panel" ${attrs}>Text</cck-popover-content></ng-template>`;
}

beforeEach(stubOverlayApis);
afterEach(() => {
  vi.restoreAllMocks();
});

describe('CCK_POPOVER_CONFIG', () => {
  it('defaults to bottom and center', async () => {
    await render(template(''), { imports });
    const dialog = await screen.findByRole('dialog');
    expect(dialog.getAttribute('data-side')).toBe('bottom');
    expect(dialog.getAttribute('data-align')).toBe('center');
  });

  it('takes the provided side and align', async () => {
    await render(template(''), { imports, providers: provided });
    const dialog = await screen.findByRole('dialog');
    expect(dialog.getAttribute('data-side')).toBe('top');
    expect(dialog.getAttribute('data-align')).toBe('start');
  });

  it('lets an input on the element win over the provided value', async () => {
    await render(template('side="right" align="end"'), { imports, providers: provided });
    const dialog = await screen.findByRole('dialog');
    expect(dialog.getAttribute('data-side')).toBe('right');
    expect(dialog.getAttribute('data-align')).toBe('end');
  });
});

describe('Popover config levels', () => {
  const rows: readonly {
    readonly name: string;
    readonly providers: unknown[];
    readonly attrs?: string;
    readonly expected: readonly [string, string];
  }[] = [
    {
      name: 'app-wide key',
      providers: [provideCckConfig({ popover: { side: 'left' } })],
      expected: ['left', 'center'],
    },
    {
      name: 'provider over app-wide, other key from app-wide',
      providers: [
        provideCckConfig({ popover: { side: 'left', align: 'end' } }),
        provideCckPopoverConfig({ side: 'top' }),
      ],
      expected: ['top', 'end'],
    },
    {
      name: 'a provider that sets one key keeps the other built-in default',
      providers: [provideCckPopoverConfig({ align: 'start' })],
      expected: ['bottom', 'start'],
    },
    {
      name: 'raw token value is the whole level',
      providers: [
        provideCckConfig({ popover: { align: 'end' } }),
        { provide: CCK_POPOVER_CONFIG, useValue: { side: 'top' } },
      ],
      expected: ['top', 'end'],
    },
    {
      name: 'input over provider',
      providers: [provideCckPopoverConfig({ side: 'top', align: 'start' })],
      attrs: 'side="right"',
      expected: ['right', 'start'],
    },
  ];

  it.each(rows)('$name', async ({ providers, attrs = '', expected }) => {
    await render(template(attrs), { imports, providers: providers as never[] });
    const dialog = await screen.findByRole('dialog');
    expect([dialog.getAttribute('data-side'), dialog.getAttribute('data-align')]).toEqual(expected);
  });

  it('reads a Signal config when the content is created', async () => {
    const config = signal<CckPopoverConfig>({ side: 'top' });
    await render(template(''), { imports, providers: [provideCckPopoverConfig(config)] });
    const dialog = await screen.findByRole('dialog');
    expect(dialog.getAttribute('data-side')).toBe('top');
  });
});
