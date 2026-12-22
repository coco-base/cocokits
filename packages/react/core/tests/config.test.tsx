// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { memo, StrictMode, useContext, useEffect, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { GlobalConfigContext } from '../src/config';
import { ConfigProvider, createComponentConfig, useLocale } from '../src/index';

/** A fixture component's config: two plain keys, two labels and an item function. */
interface FixtureConfig {
  readonly a?: string | undefined;
  readonly b?: string | undefined;
  readonly labels?: { readonly x?: string | undefined; readonly y?: string | undefined } | undefined;
  readonly itemConfig?: ((item: string) => { readonly tone: string }) | undefined;
}

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    readonly fixture?: FixtureConfig | undefined;
  }
}

const DEFAULTS = { a: 'default', b: 'default', labels: { x: 'default', y: 'default' } } satisfies FixtureConfig;
const { ConfigProvider: FixtureProvider, useConfig } = createComponentConfig('fixture', DEFAULTS);

/** The keys a level sets; `labels.x` and `labels.y` stand for the two texts. */
type Key = 'a' | 'b' | 'labels.x' | 'labels.y';

/** A config in which every key named holds the name of the level. */
function level(name: string, keys: readonly Key[], itemConfig?: FixtureConfig['itemConfig']): FixtureConfig {
  const labels: Record<string, string> = {};
  const config: Record<string, unknown> = {};
  for (const key of keys) {
    if (key.startsWith('labels.')) labels[key.slice('labels.'.length)] = name;
    else config[key] = name;
  }
  if (Object.keys(labels).length > 0) config['labels'] = labels;
  if (itemConfig) config['itemConfig'] = itemConfig;
  return config;
}

function Probe({ instance }: { readonly instance?: FixtureConfig | undefined }): ReactElement {
  const config = useConfig(instance);
  const ran = config.itemConfig?.('item').tone ?? 'none';
  return <i data-read={[config.a, config.b, config.labels.x, config.labels.y, ran].join('/')} />;
}

interface Levels {
  readonly instance?: FixtureConfig | undefined;
  readonly nearest?: FixtureConfig | undefined;
  readonly outer?: FixtureConfig | undefined;
  readonly appNearest?: FixtureConfig | undefined;
  readonly appOuter?: FixtureConfig | undefined;
}

function Tree({ levels, children }: { readonly levels: Levels; readonly children?: ReactNode }): ReactElement {
  return (
    <ConfigProvider fixture={levels.appOuter}>
      <ConfigProvider fixture={levels.appNearest}>
        <FixtureProvider {...levels.outer}>
          <FixtureProvider {...levels.nearest}>{children ?? <Probe instance={levels.instance} />}</FixtureProvider>
        </FixtureProvider>
      </ConfigProvider>
    </ConfigProvider>
  );
}

const readOf = (markup: string): string => /data-read="([^"]*)"/.exec(markup)?.[1] ?? '';

const f1 = (): { tone: string } => ({ tone: 'f1' });
const f2 = (): { tone: string } => ({ tone: 'f2' });
const f3 = (): { tone: string } => ({ tone: 'f3' });

afterEach(cleanup);

describe('precedence, rows 1 to 7 of the spec table', () => {
  // The result reads `a / b / labels.x / labels.y / the item function that ran`.
  const rows: readonly { readonly name: string; readonly levels: Levels; readonly result: string }[] = [
    { name: '1 nothing set', levels: {}, result: 'default/default/default/default/none' },
    {
      name: '2 instance, then nearest',
      levels: {
        instance: level('instance', ['a']),
        nearest: level('nearest', ['a', 'b']),
        appNearest: level('appNearest', ['a', 'b']),
      },
      result: 'instance/nearest/default/default/none',
    },
    {
      name: '3 nearest, then outer',
      levels: {
        nearest: level('nearest', ['a']),
        outer: level('outer', ['a', 'b']),
        appNearest: level('appNearest', ['a', 'b']),
      },
      result: 'nearest/outer/default/default/none',
    },
    {
      name: '4 app-wide nearest, then outer',
      levels: { appNearest: level('appNearest', ['a']), appOuter: level('appOuter', ['a', 'b']) },
      result: 'appNearest/appOuter/default/default/none',
    },
    {
      name: '5 labels merge one text at a time',
      levels: {
        instance: level('instance', ['labels.x']),
        nearest: level('nearest', ['labels.y']),
        appNearest: level('appNearest', ['labels.x', 'labels.y']),
      },
      result: 'default/default/instance/nearest/none',
    },
    {
      name: '6 an undefined instance value is not set',
      levels: {
        instance: { a: undefined },
        nearest: level('nearest', ['a']),
        appNearest: level('appNearest', ['a']),
      },
      result: 'nearest/default/default/default/none',
    },
    {
      name: '7 a function is replaced as a whole',
      levels: {
        nearest: level('nearest', [], f1),
        outer: level('outer', [], f2),
        appNearest: level('appNearest', [], f3),
      },
      result: 'default/default/default/default/f1',
    },
  ];

  for (const row of rows) {
    it(`row ${row.name}: renders ${row.result}`, () => {
      const { container } = render(<Tree levels={row.levels} />);
      expect(container.querySelector('i')?.getAttribute('data-read')).toBe(row.result);
      expect(readOf(renderToStaticMarkup(<Tree levels={row.levels} />))).toBe(row.result);
    });
  }

  it('calls only the winning item function', () => {
    const calls: string[] = [];
    const record = (name: string) => (): { tone: string } => {
      calls.push(name);
      return { tone: name };
    };
    render(
      <Tree
        levels={{
          nearest: level('nearest', [], record('f1')),
          outer: level('outer', [], record('f2')),
          appNearest: level('appNearest', [], record('f3')),
        }}
      />,
    );
    expect(calls).toEqual(['f1']);
  });

  it('does not change an input level', () => {
    const levels: Levels = {
      instance: level('instance', ['a', 'labels.x']),
      nearest: level('nearest', ['b', 'labels.y']),
      appNearest: level('appNearest', ['a']),
    };
    const copy = structuredClone(levels);
    render(<Tree levels={levels} />);
    expect(levels).toEqual(copy);
  });
});

describe('locale', () => {
  function Locale({ instance }: { readonly instance?: string | undefined }): ReactElement {
    return <i data-locale={useLocale(instance)} />;
  }
  const read = (node: ReactElement): string | null =>
    render(node).container.querySelector('i')?.getAttribute('data-locale') ?? null;

  it('reads the instance value, then the nearest app-wide provider that sets one, then en-US', () => {
    expect(read(<Locale />)).toBe('en-US');
    cleanup();
    expect(
      read(
        <ConfigProvider locale="de-DE">
          <Locale />
        </ConfigProvider>,
      ),
    ).toBe('de-DE');
    cleanup();
    expect(
      read(
        <ConfigProvider locale="de-DE">
          <ConfigProvider locale="fa-IR">
            <Locale />
          </ConfigProvider>
        </ConfigProvider>,
      ),
    ).toBe('fa-IR');
    cleanup();
    expect(
      read(
        <ConfigProvider locale="de-DE">
          <ConfigProvider>
            <Locale />
          </ConfigProvider>
        </ConfigProvider>,
      ),
    ).toBe('de-DE');
    cleanup();
    expect(
      read(
        <ConfigProvider locale="de-DE">
          <Locale instance="fr-FR" />
        </ConfigProvider>,
      ),
    ).toBe('fr-FR');
  });
});

describe('a changed provider value reaches a mounted consumer', () => {
  let renders = 0;
  const Consumer = memo(function Consumer(): ReactElement {
    useEffect(() => {
      renders += 1;
    });
    const config = useConfig();
    const locale = useLocale();
    return <i data-read={`${config.a}/${config.labels.x ?? ''}/${locale}`} />;
  });
  const stableChildren = <Consumer />;

  function Parent({
    a,
    label,
    locale,
  }: {
    readonly a: string;
    readonly label: string;
    readonly locale: string;
  }): ReactElement {
    return (
      <ConfigProvider locale={locale} fixture={{ a, labels: { x: label } }}>
        <FixtureProvider b="b">{stableChildren}</FixtureProvider>
      </ConfigProvider>
    );
  }
  const text = (container: HTMLElement): string | null =>
    container.querySelector('i')?.getAttribute('data-read') ?? null;

  it('shows a plain key, a label and the locale after a change, one render per change', () => {
    renders = 0;
    const { container, rerender } = render(<Parent a="one" label="L1" locale="de-DE" />);
    expect(text(container)).toBe('one/L1/de-DE');
    const first = renders;
    rerender(<Parent a="two" label="L1" locale="de-DE" />);
    expect(text(container)).toBe('two/L1/de-DE');
    expect(renders).toBe(first + 1);
    rerender(<Parent a="two" label="L2" locale="de-DE" />);
    expect(text(container)).toBe('two/L2/de-DE');
    expect(renders).toBe(first + 2);
    rerender(<Parent a="two" label="L2" locale="fa-IR" />);
    expect(text(container)).toBe('two/L2/fa-IR');
    expect(renders).toBe(first + 3);
  });

  it('keeps the context value of a provider re-rendered with a new, equal props object', () => {
    renders = 0;
    const { rerender } = render(<Parent a="one" label="L1" locale="de-DE" />);
    const first = renders;
    rerender(<Parent a="one" label="L1" locale="de-DE" />);
    rerender(<Parent a="one" label="L1" locale="de-DE" />);
    expect(renders).toBe(first);
  });

  it('does the same in StrictMode', () => {
    renders = 0;
    const { container, rerender } = render(
      <StrictMode>
        <Parent a="one" label="L1" locale="de-DE" />
      </StrictMode>,
    );
    const first = renders;
    rerender(
      <StrictMode>
        <Parent a="one" label="L1" locale="de-DE" />
      </StrictMode>,
    );
    expect(renders).toBe(first);
    act(() => {
      rerender(
        <StrictMode>
          <Parent a="three" label="L1" locale="de-DE" />
        </StrictMode>,
      );
    });
    expect(text(container)).toBe('three/L1/de-DE');
  });
});

const accept = (node: ReactElement): ReactElement => node;

describe('types', () => {
  it('rejects a name, a key and a value that the declared type does not have', () => {
    // Never called: this proves the compile errors only.
    const compileOnly = (): void => {
      // @ts-expect-error 'tabz' is not a key of GlobalConfig: no `declare module` added it.
      createComponentConfig('tabz', {});
      // @ts-expect-error the defaults do not match the declared type of the key.
      createComponentConfig('fixture', { a: 1 });
      // @ts-expect-error `tabz` is not a key of the app-wide config.
      accept(<ConfigProvider tabz={{}} />);
      // @ts-expect-error `a` takes a string.
      accept(<ConfigProvider fixture={{ a: 1 }} />);
      // @ts-expect-error `locale` takes a string.
      accept(<ConfigProvider locale={1} />);
      // @ts-expect-error the per-component provider takes the keys of its config only.
      accept(<FixtureProvider c="x" />);
    };
    expect(typeof compileOnly).toBe('function');
  });
});

describe('keys that name a prototype', () => {
  const hostile = (key: string): Record<string, unknown> =>
    JSON.parse(`{"${key}":{"fixture":{"a":"polluted"}}}`) as Record<string, unknown>;

  function Capture({ onRead }: { readonly onRead: (value: object) => void }): ReactElement {
    onRead(useContext(GlobalConfigContext));
    return <FixtureReader />;
  }

  function FixtureReader(): ReactElement {
    const config = useConfig();
    return <i data-read={config.a} />;
  }

  describe.each(['__proto__', 'constructor', 'prototype'])('key %s', (key) => {
    const cases: readonly { readonly name: string; readonly nest: (inner: ReactElement) => ReactElement }[] = [
      { name: 'alone', nest: (inner) => <ConfigProvider {...hostile(key)}>{inner}</ConfigProvider> },
      {
        name: 'under another provider',
        nest: (inner) => (
          <ConfigProvider fixture={{ b: 'outer' }}>
            <ConfigProvider {...hostile(key)}>{inner}</ConfigProvider>
          </ConfigProvider>
        ),
      },
      {
        name: 'over another provider',
        nest: (inner) => (
          <ConfigProvider {...hostile(key)}>
            <ConfigProvider fixture={{ b: 'near' }}>{inner}</ConfigProvider>
          </ConfigProvider>
        ),
      },
    ];
    it.each(cases)('keeps the built-in value and Object.prototype, $name', ({ nest }) => {
      const seen: object[] = [];
      const { container } = render(nest(<Capture onRead={(value) => seen.push(value)} />));
      const value = seen[0];
      expect(container.querySelector('i')?.getAttribute('data-read')).toBe('default');
      expect(Object.getPrototypeOf(value)).toBe(Object.prototype);
      expect((value as { fixture?: unknown }).fixture).not.toEqual({ a: 'polluted' });
    });
  });
});
