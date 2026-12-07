// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { ToggleGroupConfigProvider, type ToggleGroupConfig } from '../index';
import { Example, pressedNames } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** The levels the group reads `disallowEmpty` from, from the outside in. `instance` is the prop of the group. */
interface Levels {
  readonly app?: ToggleGroupConfig;
  readonly outer?: ToggleGroupConfig;
  readonly nearest?: ToggleGroupConfig;
  readonly instance?: boolean;
  readonly loop?: boolean;
}

function Tree({ levels }: { readonly levels: Levels }): ReactElement {
  return (
    <ConfigProvider toggleGroup={levels.app}>
      <ToggleGroupConfigProvider {...levels.outer}>
        <ToggleGroupConfigProvider {...levels.nearest}>
          <Example
            defaultValue="bold"
            strictMode={false}
            {...(levels.instance === undefined ? {} : { disallowEmpty: levels.instance })}
            {...(levels.loop === undefined ? {} : { loop: levels.loop })}
          />
        </ToggleGroupConfigProvider>
      </ToggleGroupConfigProvider>
    </ConfigProvider>
  );
}

describe('ToggleGroup disallowEmpty, from each level', () => {
  const rows: readonly { readonly name: string; readonly levels: Levels; readonly kept: boolean }[] = [
    { name: 'the built-in default (false)', levels: {}, kept: false },
    { name: 'the app-wide key', levels: { app: { disallowEmpty: true } }, kept: true },
    {
      name: 'a provider over the app-wide key',
      levels: { app: { disallowEmpty: true }, nearest: { disallowEmpty: false } },
      kept: false,
    },
    {
      name: 'the nearest provider over the outer one',
      levels: { outer: { disallowEmpty: false }, nearest: { disallowEmpty: true } },
      kept: true,
    },
    {
      name: 'the outer provider when the nearest sets none',
      levels: { outer: { disallowEmpty: true }, nearest: {} },
      kept: true,
    },
    {
      name: 'the prop over a provider',
      levels: { nearest: { disallowEmpty: true }, instance: false },
      kept: false,
    },
    { name: 'the prop over the app-wide key', levels: { app: { disallowEmpty: false }, instance: true }, kept: true },
  ];

  for (const row of rows) {
    it(`reads ${row.name}: a second press ${row.kept ? 'keeps' : 'clears'} the Toggle`, async () => {
      render(<Tree levels={row.levels} />);
      await userEvent.click(screen.getByRole('radio', { name: 'Bold' }));
      expect(pressedNames(screen.getByRole('radiogroup'))).toEqual(row.kept ? ['Bold'] : []);
    });
  }

  it('lets loop ignore every config level', async () => {
    const user = userEvent.setup();
    render(<Tree levels={{ app: { disallowEmpty: true }, loop: false }} />);
    screen.getByRole('radio', { name: 'Underline' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: 'Underline' }));
  });
});
