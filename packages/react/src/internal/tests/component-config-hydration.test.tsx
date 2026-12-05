// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { Dialog, DialogConfigProvider } from '../../dialog';
import { Popover, PopoverConfigProvider } from '../../popover';
import { Select, SelectConfigProvider } from '../../select';
import { Tabs, TabsConfigProvider } from '../../tabs';
import { Tooltip } from '../../tooltip';

/** The five components under one app-wide config and one per-component provider each. */
function App(): ReactElement {
  return (
    <ConfigProvider
      locale="de-DE"
      select={{ typeaheadDebounceInterval: 900 }}
      tabs={{ forceMount: true }}
      dialog={{ disableClose: true }}
      popover={{ side: 'top' }}
      tooltip={{ delayDuration: 100 }}
    >
      <SelectConfigProvider canSelectNullableOptions>
        <Select.Root defaultValue="Cake">
          <Select.Trigger aria-label="Dish">
            <Select.Value />
          </Select.Trigger>
        </Select.Root>
      </SelectConfigProvider>
      <TabsConfigProvider activationMode="manual">
        <Tabs.Root defaultValue="one">
          <Tabs.List aria-label="Sections">
            <Tabs.Trigger value="one">One</Tabs.Trigger>
            <Tabs.Trigger value="two">Two</Tabs.Trigger>
          </Tabs.List>
          <Tabs.Content value="one">First panel</Tabs.Content>
          <Tabs.Content value="two">Second panel</Tabs.Content>
        </Tabs.Root>
      </TabsConfigProvider>
      <DialogConfigProvider maxWidth={480}>
        <Dialog.Root>
          <Dialog.Trigger>Open dialog</Dialog.Trigger>
          <Dialog.Content aria-label="Settings">Dialog text</Dialog.Content>
        </Dialog.Root>
      </DialogConfigProvider>
      <PopoverConfigProvider align="start">
        <Popover.Root>
          <Popover.Trigger>Open popover</Popover.Trigger>
          <Popover.Content aria-label="Share">Popover text</Popover.Content>
        </Popover.Root>
      </PopoverConfigProvider>
      <Tooltip.Provider skipDelayDuration={50}>
        <Tooltip.Root>
          <Tooltip.Trigger aria-label="Copy">Copy</Tooltip.Trigger>
          <Tooltip.Content>Copy link</Tooltip.Content>
        </Tooltip.Root>
      </Tooltip.Provider>
    </ConfigProvider>
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('component config on the server and in hydration', () => {
  it('renders the config in the server HTML: a force-mounted panel keeps its children', () => {
    const html = renderToString(<App />);
    expect(html).toContain('Second panel');
    expect(html).not.toContain('Dialog text');
  });

  it('hydrates the server HTML without a mismatch and renders the same', () => {
    const host = document.body.appendChild(document.createElement('div'));
    host.innerHTML = renderToString(<App />);
    const before = host.innerHTML;
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(<App />, { container: host, hydrate: true });
    expect(error.mock.calls).toEqual([]);
    // The Tooltip adds the description of its trigger after mount, by design: that is not a config fact.
    expect(host.innerHTML.replace(/ aria-describedby="[^"]*"/g, '')).toBe(before);
  });
});
