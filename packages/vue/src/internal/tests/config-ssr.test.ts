// @vitest-environment jsdom
import { createSSRApp, h, type App, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { provideConfig } from '@cocokits/vue-core';
import { DialogContent, DialogRoot, DialogTrigger } from '../../dialog';
import { PopoverContent, PopoverRoot, PopoverTrigger } from '../../popover';
import { item, selectRoot } from '../../select/tests/fixtures';
import { TabsContent, TabsList, TabsRoot, TabsTrigger } from '../../tabs';
import { TooltipContent, TooltipProvider, TooltipRoot, TooltipTrigger } from '../../tooltip';

let mounted: App | undefined;
afterEach(() => {
  mounted?.unmount();
  mounted = undefined;
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const views: Record<string, () => VNode> = {
  tabs: () =>
    h(TabsRoot, { defaultValue: 'a' }, () => [
      h(TabsList, { 'aria-label': 'Tabs' }, () => [
        h(TabsTrigger, { value: 'a' }, () => 'A'),
        h(TabsTrigger, { value: 'b' }, () => 'B'),
      ]),
      h(TabsContent, { value: 'a' }, () => 'Panel A'),
      h(TabsContent, { value: 'b' }, () => 'Panel B'),
    ]),
  select: () => selectRoot({ name: 'dish', modelValue: null }, { items: () => [item(null, 'None'), item('Cake')] }),
  dialog: () =>
    h(DialogRoot, null, () => [h(DialogTrigger, null, () => 'Open'), h(DialogContent, null, () => 'Content')]),
  popover: () =>
    h(PopoverRoot, null, () => [h(PopoverTrigger, null, () => 'Open'), h(PopoverContent, null, () => 'Content')]),
  tooltip: () =>
    h(TooltipProvider, null, () =>
      h(TooltipRoot, null, () => [
        h(TooltipTrigger, { 'aria-label': 'Tip' }, () => 'Tip'),
        h(TooltipContent, null, () => 'Tip text'),
      ]),
    ),
};

const config = {
  locale: 'de-DE',
  tabs: { unmountOnHide: false, activationMode: 'manual' as const },
  select: { canSelectNullableOptions: true, typeaheadDebounceInterval: 100 },
  dialog: { modal: false, disableClose: true },
  popover: { side: 'top' as const, align: 'start' as const },
  tooltip: { delayDuration: 100, side: 'bottom' as const },
};

function makeApp(name: string): App {
  const app = createSSRApp({ render: () => h('div', [views[name]()]) });
  provideConfig(config, app);
  return app;
}

describe('components with an app-wide config, on the server and hydrated', () => {
  it('renders the server markup the config asks for: a hidden panel keeps its content', async () => {
    expect(await renderToString(makeApp('tabs'))).toContain('Panel B');
  });

  it.each(Object.keys(views))('hydrates the %s markup without a mismatch or a warning', async (name) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = await renderToString(makeApp(name));
    const serverHtml = container.innerHTML;
    mounted = makeApp(name);
    mounted.mount(container);
    expect(container.innerHTML).toBe(serverHtml);
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });
});
