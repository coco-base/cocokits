// @vitest-environment jsdom
import { createApp, createSSRApp, defineComponent, h, nextTick, ref, type App, type Component } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createComponentConfig,
  provideConfig,
  useLocale,
  type ComponentConfigOf,
  type GlobalConfig,
} from '../src/index';

/** The config of the fixture component the tests resolve. */
interface FixtureConfig {
  a?: string | undefined;
  b?: string;
  labels?: { x?: string; y?: string };
  itemConfig?: (item: string) => string;
}

declare module '../src/config' {
  interface GlobalConfig {
    fixture?: FixtureConfig;
  }
}

const DEFAULTS: ComponentConfigOf<'fixture'> = { a: 'default', b: 'default', labels: { x: 'default', y: 'default' } };
const fixture = createComponentConfig('fixture', DEFAULTS);

afterEach(() => {
  vi.restoreAllMocks();
});

/** The keys a level sets, each with the name of the level as its value. */
type Keys = readonly ('a' | 'b' | 'labels.x' | 'labels.y')[];
function level(name: string, keys: Keys): FixtureConfig {
  const labels = {
    ...(keys.includes('labels.x') ? { x: name } : {}),
    ...(keys.includes('labels.y') ? { y: name } : {}),
  };
  return {
    ...(keys.includes('a') ? { a: name } : {}),
    ...(keys.includes('b') ? { b: name } : {}),
    ...(Object.keys(labels).length > 0 ? { labels } : {}),
  };
}

/** Nests a component that provides a config around the content. */
function provider(use: () => void, content: Component): Component {
  return defineComponent({
    setup() {
      use();
      return () => h(content);
    },
  });
}

interface Levels {
  readonly instance?: FixtureConfig;
  readonly nearest?: FixtureConfig;
  readonly outer?: FixtureConfig;
  readonly appNearest?: FixtureConfig;
  readonly appOuter?: FixtureConfig;
}

/** Builds the tree of one table row; the probe prints what the instance resolves. */
function tree(levels: Levels, create: (root: Component) => App): { app: App; text: () => string } {
  const text = { value: '' };
  const Probe = defineComponent({
    setup() {
      const config = fixture.useConfig(() => levels.instance);
      return () => {
        const value = config.value;
        text.value = JSON.stringify({ a: value.a, b: value.b, x: value.labels?.x, y: value.labels?.y });
        return h('i', text.value);
      };
    },
  });
  // The outer provider wraps the nearest one: it is set up first.
  const nested = [levels.outer, levels.nearest].filter((value) => value !== undefined);
  let content: Component = Probe;
  for (const config of nested.reverse())
    content = provider(() => {
      fixture.provideConfig(config);
    }, content);
  if (levels.appNearest) {
    const appNearest = levels.appNearest;
    content = provider(() => {
      provideConfig({ fixture: appNearest });
    }, content);
  }
  const app = create(content);
  if (levels.appOuter) provideConfig({ fixture: levels.appOuter }, app);
  return { app, text: () => text.value };
}

type Key = 'a' | 'b' | 'x' | 'y';
/** The expected value per key, named after the level that sets it. */
const read = (a: string, b: string, x: string, y: string): Record<Key, string> => ({ a, b, x, y });

const rows: readonly { row: number; levels: Levels; expected: Record<Key, string> }[] = [
  { row: 1, levels: {}, expected: read('default', 'default', 'default', 'default') },
  {
    row: 2,
    levels: {
      instance: level('instance', ['a']),
      nearest: level('nearest', ['a', 'b']),
      appNearest: level('appNearest', ['a', 'b']),
    },
    expected: read('instance', 'nearest', 'default', 'default'),
  },
  {
    row: 3,
    levels: {
      nearest: level('nearest', ['a']),
      outer: level('outer', ['a', 'b']),
      appNearest: level('appNearest', ['a', 'b']),
    },
    expected: read('nearest', 'outer', 'default', 'default'),
  },
  {
    row: 4,
    levels: { appNearest: level('appNearest', ['a']), appOuter: level('appOuter', ['a', 'b']) },
    expected: read('appNearest', 'appOuter', 'default', 'default'),
  },
  {
    row: 5,
    levels: {
      instance: level('instance', ['labels.x']),
      nearest: level('nearest', ['labels.y']),
      appNearest: level('appNearest', ['labels.x', 'labels.y']),
    },
    expected: read('default', 'default', 'instance', 'nearest'),
  },
  {
    row: 6,
    levels: {
      instance: { a: undefined },
      nearest: level('nearest', ['a']),
      appNearest: level('appNearest', ['a']),
    },
    expected: read('nearest', 'default', 'default', 'default'),
  },
];

describe('component config precedence (server render)', () => {
  it.each(rows)('table row $row reads the value of the level that wins', async ({ levels, expected }) => {
    const { app, text } = tree(levels, (root) => createSSRApp(root));
    await renderToString(app);
    expect(JSON.parse(text())).toEqual(expected);
  });

  it('row 7: the item function of the highest level runs, the others never', async () => {
    const f1 = vi.fn((item: string) => `f1:${item}`);
    const f2 = vi.fn((item: string) => `f2:${item}`);
    const f3 = vi.fn((item: string) => `f3:${item}`);
    let result = '';
    const Probe = defineComponent({
      setup() {
        const config = fixture.useConfig();
        return () => {
          result = config.value.itemConfig?.('item') ?? '';
          return h('i', result);
        };
      },
    });
    const nearest = provider(() => {
      fixture.provideConfig({ itemConfig: f1 });
    }, Probe);
    const outer = provider(() => {
      fixture.provideConfig({ itemConfig: f2 });
    }, nearest);
    const app = createSSRApp(
      provider(() => {
        provideConfig({ fixture: { itemConfig: f3 } });
      }, outer),
    );
    await renderToString(app);
    expect(result).toBe('f1:item');
    expect(f1).toHaveBeenCalledWith('item');
    expect(f2).not.toHaveBeenCalled();
    expect(f3).not.toHaveBeenCalled();
  });

  it('does not mutate the levels it merges', async () => {
    const instance = level('instance', ['a', 'labels.x']);
    const nearest = level('nearest', ['b', 'labels.y']);
    const snapshot = JSON.stringify([instance, nearest, DEFAULTS]);
    const { app } = tree({ instance, nearest }, (root) => createSSRApp(root));
    await renderToString(app);
    expect(JSON.stringify([instance, nearest, DEFAULTS])).toBe(snapshot);
  });
});

describe('a changed provider value reaches a mounted consumer', () => {
  it('updates a plain key and a label of the per-component provider', async () => {
    const config = ref<FixtureConfig>({ a: 'one', labels: { x: 'first' } });
    const host = document.createElement('div');
    const Probe = defineComponent({
      setup() {
        const resolved = fixture.useConfig();
        return () => h('i', [resolved.value.a, resolved.value.labels?.x].join('/'));
      },
    });
    const app = createApp(
      provider(() => {
        fixture.provideConfig(config);
      }, Probe),
    );
    app.mount(host);
    expect(host.textContent).toBe('one/first');
    config.value = { a: 'two', labels: { x: 'second' } };
    await nextTick();
    expect(host.textContent).toBe('two/second');
    app.unmount();
  });

  it('updates a key of the app-wide provider', async () => {
    const config = ref<GlobalConfig>({ fixture: { a: 'one' } });
    const host = document.createElement('div');
    const Probe = defineComponent({
      setup() {
        const resolved = fixture.useConfig();
        return () => h('i', resolved.value.a);
      },
    });
    const app = createApp(Probe);
    provideConfig(config, app);
    app.mount(host);
    expect(host.textContent).toBe('one');
    config.value = { fixture: { a: 'two' } };
    await nextTick();
    expect(host.textContent).toBe('two');
    app.unmount();
  });
});

describe('locale', () => {
  const Probe = defineComponent({
    props: { locale: { type: String, default: undefined } },
    setup(props) {
      const locale = useLocale(() => props.locale);
      return () => h('i', { 'data-locale': locale.value }, locale.value);
    },
  });

  it('defaults to en-US without a provider', async () => {
    expect(await renderToString(createSSRApp(Probe))).toContain('data-locale="en-US"');
  });

  it('takes the nearest app-wide locale over an outer one', async () => {
    const app = createSSRApp(
      provider(() => {
        provideConfig({ locale: 'de-DE' });
      }, Probe),
    );
    provideConfig({ locale: 'fa-IR' }, app);
    expect(await renderToString(app)).toContain('data-locale="de-DE"');
  });

  it('takes an outer locale when the nearest provider sets none', async () => {
    const app = createSSRApp(
      provider(() => {
        provideConfig({});
      }, Probe),
    );
    provideConfig({ locale: 'fa-IR' }, app);
    expect(await renderToString(app)).toContain('data-locale="fa-IR"');
  });

  it('lets the own value win', async () => {
    const app = createSSRApp(Probe, { locale: 'fr-FR' });
    provideConfig({ locale: 'de-DE' }, app);
    expect(await renderToString(app)).toContain('data-locale="fr-FR"');
  });

  it('updates a mounted component when the provided locale changes', async () => {
    const config = ref<GlobalConfig>({ locale: 'de-DE' });
    const host = document.createElement('div');
    const app = createApp(Probe);
    provideConfig(config, app);
    app.mount(host);
    expect(host.textContent).toBe('de-DE');
    config.value = { locale: 'fr-FR' };
    await nextTick();
    expect(host.textContent).toBe('fr-FR');
    app.unmount();
  });

  it('hydrates the server markup without a warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const make = (): App => {
      const app = createSSRApp(Probe);
      provideConfig({ locale: 'de-DE' }, app);
      return app;
    };
    const host = document.createElement('div');
    host.innerHTML = await renderToString(make());
    const serverHtml = host.innerHTML;
    const app = make();
    app.mount(host);
    expect(host.innerHTML).toBe(serverHtml);
    expect(warn).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    app.unmount();
  });
});

describe('component names are checked by the compiler', () => {
  it('rejects a name that no declaration added and a wrong value', () => {
    // @ts-expect-error `tabz` was not added to `GlobalConfig` by a `declare module`.
    expect(() => createComponentConfig('tabz', {})).not.toThrow();
    // @ts-expect-error `a` is a string.
    const wrong: GlobalConfig = { fixture: { a: 1 } };
    // @ts-expect-error `tabz` is no key of the app-wide config.
    const unknown: GlobalConfig = { tabz: {} };
    // @ts-expect-error the defaults must match the declared type.
    createComponentConfig('fixture', { a: 1 });
    expect([wrong, unknown]).toHaveLength(2);
  });
});
