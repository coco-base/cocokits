// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { Tabs, TabsConfigProvider, type TabsConfig, type TabsRootProps } from '../index';
import { selectedTabs, tab } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** The levels a Tabs part reads a key from, from the outside in. `instance` is the prop of the part that reads it. */
interface Levels {
  readonly app?: TabsConfig;
  readonly outer?: TabsConfig;
  readonly nearest?: TabsConfig;
  readonly instance?: TabsConfig;
}

function Tree({ levels }: { readonly levels: Levels }): ReactElement {
  const { activationMode, forceMount } = levels.instance ?? {};
  const root: TabsRootProps = activationMode === undefined ? {} : { activationMode };
  return (
    <ConfigProvider tabs={levels.app}>
      <TabsConfigProvider {...levels.outer}>
        <TabsConfigProvider {...levels.nearest}>
          <Tabs.Root defaultValue="one" {...root}>
            <Tabs.List aria-label="Sections">
              <Tabs.Trigger value="one">One</Tabs.Trigger>
              <Tabs.Trigger value="two">Two</Tabs.Trigger>
            </Tabs.List>
            <Tabs.Content value="one">First panel</Tabs.Content>
            <Tabs.Content value="two" {...(forceMount === undefined ? {} : { forceMount })}>
              Second panel
            </Tabs.Content>
          </Tabs.Root>
        </TabsConfigProvider>
      </TabsConfigProvider>
    </ConfigProvider>
  );
}

describe('Tabs activationMode, read by the Root, from each level', () => {
  const rows: readonly { readonly name: string; readonly levels: Levels; readonly selected: string }[] = [
    { name: 'the built-in default (automatic)', levels: {}, selected: 'Two' },
    { name: 'the app-wide key', levels: { app: { activationMode: 'manual' } }, selected: 'One' },
    {
      name: 'a provider over the app-wide key',
      levels: { app: { activationMode: 'manual' }, nearest: { activationMode: 'automatic' } },
      selected: 'Two',
    },
    {
      name: 'the nearest provider over the outer one',
      levels: { outer: { activationMode: 'automatic' }, nearest: { activationMode: 'manual' } },
      selected: 'One',
    },
    {
      name: 'the outer provider when the nearest sets none',
      levels: { outer: { activationMode: 'manual' }, nearest: {} },
      selected: 'One',
    },
    {
      name: 'the prop of the Root over a provider',
      levels: { nearest: { activationMode: 'manual' }, instance: { activationMode: 'automatic' } },
      selected: 'Two',
    },
    {
      name: 'the prop of the Root over the app-wide key',
      levels: { app: { activationMode: 'automatic' }, instance: { activationMode: 'manual' } },
      selected: 'One',
    },
  ];

  for (const row of rows) {
    it(`reads ${row.name}: an arrow key leaves "${row.selected}" selected`, async () => {
      const user = userEvent.setup();
      render(<Tree levels={row.levels} />);
      await user.click(tab('One'));
      await user.keyboard('{ArrowRight}');
      expect(selectedTabs()).toEqual([row.selected]);
      expect(document.activeElement).toBe(tab('Two'));
    });
  }
});

describe('Tabs forceMount, read by every Content, from each level', () => {
  const rows: readonly { readonly name: string; readonly levels: Levels; readonly kept: boolean }[] = [
    { name: 'the built-in default', levels: {}, kept: false },
    { name: 'the app-wide key', levels: { app: { forceMount: true } }, kept: true },
    { name: 'a provider', levels: { nearest: { forceMount: true } }, kept: true },
    {
      name: 'a provider over the app-wide key',
      levels: { app: { forceMount: true }, nearest: { forceMount: false } },
      kept: false,
    },
    {
      name: 'the outer provider when the nearest sets none',
      levels: { outer: { forceMount: true }, nearest: {} },
      kept: true,
    },
    { name: 'the prop of the Content', levels: { instance: { forceMount: true } }, kept: true },
    {
      name: 'the prop of the Content over a provider',
      levels: { nearest: { forceMount: true }, instance: { forceMount: false } },
      kept: false,
    },
  ];

  for (const row of rows) {
    it(`reads ${row.name}: the hidden panel ${row.kept ? 'keeps' : 'drops'} its children`, () => {
      const { container } = render(<Tree levels={row.levels} />);
      const panels = [...container.querySelectorAll('[role="tabpanel"]')];
      expect(panels).toHaveLength(2);
      expect(panels[1]?.hasAttribute('hidden')).toBe(true);
      expect(panels[1]?.textContent).toBe(row.kept ? 'Second panel' : '');
    });
  }

  it('reads the config in every Content, not only one', () => {
    const { container } = render(
      <TabsConfigProvider forceMount>
        <Tabs.Root defaultValue="one">
          <Tabs.List aria-label="Sections">
            <Tabs.Trigger value="one">One</Tabs.Trigger>
            <Tabs.Trigger value="two">Two</Tabs.Trigger>
          </Tabs.List>
          <Tabs.Content value="one">First panel</Tabs.Content>
          <Tabs.Content value="two">Second panel</Tabs.Content>
        </Tabs.Root>
      </TabsConfigProvider>,
    );
    expect([...container.querySelectorAll('[role="tabpanel"]')].map((panel) => panel.textContent)).toEqual([
      'First panel',
      'Second panel',
    ]);
  });
});

describe('Tabs config types', () => {
  it('rejects a key and a value that the declared config does not have', () => {
    // Never called: this proves the compile errors only.
    const compileOnly = (): ReactElement[] => [
      // @ts-expect-error `tabz` is not a key of the app-wide config.
      <ConfigProvider tabz={{}} />,
      // @ts-expect-error `diagonal` is not an activation mode.
      <ConfigProvider tabs={{ activationMode: 'diagonal' }} />,
      // @ts-expect-error the per-component provider takes the keys of the Tabs config only.
      <TabsConfigProvider orientation="vertical" />,
      <ConfigProvider locale="de-DE" tabs={{ activationMode: 'manual', forceMount: true }} />,
    ];
    expect(typeof compileOnly).toBe('function');
  });
});
