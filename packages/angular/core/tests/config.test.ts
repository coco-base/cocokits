import {
  Component,
  InjectionToken,
  LOCALE_ID,
  inject,
  input,
  isSignal,
  signal,
  type Provider,
  type Signal,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import {
  CCK_CONFIG,
  injectComponentConfig,
  injectLocale,
  provideCckConfig,
  provideComponentConfig,
  type CckGlobalConfig,
} from '../src/index';

interface FixtureConfig {
  readonly a?: string | undefined;
  readonly b?: string | undefined;
  readonly labels?: Readonly<Record<string, string>> | undefined;
  readonly itemConfig?: ((item: string) => { readonly tone: string }) | undefined;
}

declare module '../src/config' {
  interface CckGlobalConfig {
    fixture?: FixtureConfig | undefined;
  }
}

const FIXTURE_CONFIG = new InjectionToken<FixtureConfig | Signal<FixtureConfig>>('FIXTURE_CONFIG');
const provideFixtureConfig = (config: FixtureConfig | Signal<FixtureConfig>): Provider =>
  provideComponentConfig(FIXTURE_CONFIG, config);

const DEFAULTS: FixtureConfig = { a: 'default', b: 'default', labels: { x: 'default', y: 'default' } };

/** What each level sets, by the names the spec's precedence table uses. */
const nearest = signal<FixtureConfig>({});
const appNearest = signal<CckGlobalConfig>({});
const rawNearest = signal<FixtureConfig>({});

@Component({
  selector: 'fixture-leaf',
  template: `<p data-testid="out">{{ a() }}/{{ b() }}/{{ lx() }}/{{ ly() }}/{{ tone() }}</p>`,
})
class Leaf {
  readonly instanceA = input<string | undefined>(undefined);
  readonly instanceLabels = input<Readonly<Record<string, string>> | undefined>(undefined);
  protected readonly config = injectComponentConfig('fixture', FIXTURE_CONFIG, DEFAULTS, () => ({
    a: this.instanceA(),
    labels: this.instanceLabels(),
  }));
  protected readonly a = () => this.config().a;
  protected readonly b = () => this.config().b;
  protected readonly lx = () => this.config().labels?.['x'];
  protected readonly ly = () => this.config().labels?.['y'];
  protected readonly tone = () => this.config().itemConfig?.('item').tone ?? '-';
}

@Component({
  selector: 'fixture-mid',
  imports: [Leaf],
  providers: [provideFixtureConfig(nearest), provideCckConfig(appNearest)],
  template: `<fixture-leaf [instanceA]="instanceA()" [instanceLabels]="instanceLabels()" />`,
})
class Mid {
  readonly instanceA = input<string | undefined>(undefined);
  readonly instanceLabels = input<Readonly<Record<string, string>> | undefined>(undefined);
}

@Component({
  selector: 'fixture-raw-mid',
  imports: [Leaf],
  providers: [{ provide: FIXTURE_CONFIG, useFactory: () => rawNearest() }, provideCckConfig(appNearest)],
  template: `<fixture-leaf />`,
})
class RawMid {
  readonly marker = true;
}

const read = (): string => screen.getByTestId('out').textContent;

interface Row {
  readonly name: string;
  readonly instance?: { a?: string | undefined; labels?: Record<string, string> };
  readonly nearest?: FixtureConfig;
  readonly outer?: FixtureConfig;
  readonly appNearest?: FixtureConfig;
  readonly appOuter?: FixtureConfig;
  /** `a / b / labels.x / labels.y` */
  readonly result: string;
}

const rows: readonly Row[] = [
  { name: '1 nothing set', result: 'default/default/default/default/-' },
  {
    name: '2 instance, nearest and app-wide set `a`',
    instance: { a: 'instance' },
    nearest: { a: 'nearest', b: 'nearest' },
    appNearest: { a: 'appNearest', b: 'appNearest' },
    result: 'instance/nearest/default/default/-',
  },
  {
    name: '3 nearest over outer',
    nearest: { a: 'nearest' },
    outer: { a: 'outer', b: 'outer' },
    appNearest: { a: 'appNearest', b: 'appNearest' },
    result: 'nearest/outer/default/default/-',
  },
  {
    name: '4 app-wide levels',
    appNearest: { a: 'appNearest' },
    appOuter: { a: 'appOuter', b: 'appOuter' },
    result: 'appNearest/appOuter/default/default/-',
  },
  {
    name: '5 labels merge one text at a time',
    instance: { labels: { x: 'instance' } },
    nearest: { labels: { y: 'nearest' } },
    appNearest: { labels: { x: 'appNearest', y: 'appNearest' } },
    result: 'default/default/instance/nearest/-',
  },
  {
    name: '6 an undefined instance value is not set',
    instance: { a: undefined },
    nearest: { a: 'nearest' },
    appNearest: { a: 'appNearest' },
    result: 'nearest/default/default/default/-',
  },
  {
    name: '7 a function is replaced as a whole: only the nearest runs',
    nearest: { itemConfig: () => ({ tone: 'f1' }) },
    outer: { itemConfig: () => ({ tone: 'f2' }) },
    appNearest: { itemConfig: () => ({ tone: 'f3' }) },
    result: 'default/default/default/default/f1',
  },
];

describe('component config precedence', () => {
  it.each(rows)('row $name', async (row) => {
    nearest.set(row.nearest ?? {});
    appNearest.set({ fixture: row.appNearest });
    const providers = [
      ...(row.outer ? [provideFixtureConfig(row.outer)] : []),
      ...(row.appOuter ? [provideCckConfig({ fixture: row.appOuter })] : []),
    ];
    await render(Mid, {
      providers,
      inputs: { instanceA: row.instance?.a, instanceLabels: row.instance?.labels },
    });
    expect(read()).toBe(row.result);
  });

  it('row 7 calls only the nearest function', async () => {
    const calls: string[] = [];
    nearest.set({ itemConfig: () => (calls.push('f1'), { tone: 'f1' }) });
    appNearest.set({ fixture: { itemConfig: () => (calls.push('f3'), { tone: 'f3' }) } });
    await render(Mid, {
      providers: [provideFixtureConfig({ itemConfig: () => (calls.push('f2'), { tone: 'f2' }) })],
    });
    expect(new Set(calls)).toEqual(new Set(['f1']));
  });

  it('row 8 a raw token value is the whole per-component level', async () => {
    rawNearest.set({ a: 'nearest' });
    appNearest.set({ fixture: { a: 'appNearest', b: 'appNearest' } });
    await render(RawMid, { providers: [provideFixtureConfig({ a: 'outer', b: 'outer' })] });
    expect(read()).toBe('nearest/appNearest/default/default/-');
  });

  it('does not mutate any level', async () => {
    const level: FixtureConfig = Object.freeze({ a: 'outer', labels: Object.freeze({ x: 'outer' }) });
    nearest.set({});
    appNearest.set({});
    await render(Mid, { providers: [provideFixtureConfig(level)] });
    expect(level).toEqual({ a: 'outer', labels: { x: 'outer' } });
  });
});

describe('a changed provider value reaches a mounted consumer', () => {
  it('through a Signal config, for a plain key, a label and a function', async () => {
    const config = signal<FixtureConfig>({ a: 'one', labels: { x: 'one' }, itemConfig: () => ({ tone: 't1' }) });
    nearest.set({});
    appNearest.set({});
    const { fixture } = await render(Mid, { providers: [provideFixtureConfig(config)] });
    expect(read()).toBe('one/default/one/default/t1');
    config.set({ a: 'two', labels: { x: 'two' }, itemConfig: () => ({ tone: 't2' }) });
    await fixture.whenStable();
    expect(read()).toBe('two/default/two/default/t2');
  });

  it('through a Signal app-wide config', async () => {
    const config = signal<CckGlobalConfig>({ fixture: { a: 'one' } });
    nearest.set({});
    appNearest.set({});
    const { fixture } = await render(Mid, { providers: [provideCckConfig(config)] });
    expect(read().split('/')[0]).toBe('one');
    config.set({ fixture: { a: 'two' } });
    await fixture.whenStable();
    expect(read().split('/')[0]).toBe('two');
  });
});

@Component({ selector: 'fixture-locale', template: `<p data-testid="out">{{ locale() }}</p>` })
class LocaleProbe {
  protected readonly locale = injectLocale();
}

@Component({
  selector: 'fixture-locale-nested',
  imports: [LocaleProbe],
  providers: [provideCckConfig({ fixture: {} })],
  template: `<fixture-locale />`,
})
class LocaleNestedWithoutLocale {
  readonly marker = true;
}

@Component({
  selector: 'fixture-locale-inner',
  imports: [LocaleProbe],
  providers: [provideCckConfig({ locale: 'fa-IR' })],
  template: `<fixture-locale />`,
})
class LocaleInner {
  readonly marker = true;
}

describe('locale', () => {
  it('is the LOCALE_ID of Angular without a provider', async () => {
    await render(LocaleProbe);
    expect(read()).toBe('en-US');
    TestBed.resetTestingModule();
    await render(LocaleProbe, { providers: [{ provide: LOCALE_ID, useValue: 'fr-FR' }] });
    expect(read()).toBe('fr-FR');
  });

  it('is the app-wide locale over LOCALE_ID, and a nearest provider wins', async () => {
    await render(LocaleInner, {
      providers: [provideCckConfig({ locale: 'de-DE' }), { provide: LOCALE_ID, useValue: 'fr-FR' }],
    });
    expect(read()).toBe('fa-IR');
  });

  it('comes from the provider above when the nearest one sets none', async () => {
    await render(LocaleNestedWithoutLocale, { providers: [provideCckConfig({ locale: 'de-DE' })] });
    expect(read()).toBe('de-DE');
  });

  it('follows a Signal config', async () => {
    const config = signal<CckGlobalConfig>({ locale: 'de-DE' });
    const { fixture } = await render(LocaleProbe, { providers: [provideCckConfig(config)] });
    expect(read()).toBe('de-DE');
    config.set({ locale: 'fa-IR' });
    await fixture.whenStable();
    expect(read()).toBe('fa-IR');
  });
});

describe('types', () => {
  it('rejects a component key no declare module added, and a wrong value', () => {
    const wrongName = (): unknown =>
      // @ts-expect-error 'tabz' is not a key of CckGlobalConfig
      injectComponentConfig('tabz', FIXTURE_CONFIG, DEFAULTS);
    expect(typeof wrongName).toBe('function');
    // @ts-expect-error the value of `locale` is a string
    const wrongValue: CckGlobalConfig = { locale: 3 };
    // @ts-expect-error a key no component declared
    const wrongKey: CckGlobalConfig = { tabz: {} };
    expect([wrongValue, wrongKey]).toHaveLength(2);
  });
});

const probeNear = signal<CckGlobalConfig>({});

@Component({ selector: 'fixture-probe', template: '' })
class Probe {
  readonly app = inject(CCK_CONFIG);
}

@Component({
  selector: 'fixture-probe-host',
  imports: [Probe],
  providers: [provideCckConfig(probeNear)],
  template: `<fixture-probe />`,
})
class ProbeHost {
  readonly marker = true;
}

describe('an app-wide config level with a prototype key', () => {
  const polluted = (key = '__proto__'): CckGlobalConfig =>
    JSON.parse(`{"${key}":{"fixture":{"a":"polluted"}}}`) as CckGlobalConfig;

  /** The merged app-wide config the nearest `provideCckConfig` gives: `near` over the `outer` level, if any. */
  async function merged(near: CckGlobalConfig, outer?: CckGlobalConfig): Promise<CckGlobalConfig> {
    probeNear.set(near);
    const { fixture } = await render(ProbeHost, { providers: outer ? [provideCckConfig(outer)] : [] });
    const app = fixture.debugElement.children[0]?.componentInstance as Probe;
    return isSignal(app.app) ? app.app() : app.app;
  }

  const rows: readonly {
    readonly name: string;
    readonly near: () => CckGlobalConfig;
    readonly outer?: () => CckGlobalConfig;
  }[] = [
    { name: 'alone', near: polluted },
    { name: 'under a second level', near: polluted, outer: () => ({ fixture: { b: 'outer' } }) },
    { name: 'over a second level', near: () => ({ fixture: { b: 'near' } }), outer: polluted },
  ];

  it.each(rows)('a `__proto__` key $name sets no prototype and no inherited key', async ({ near, outer }) => {
    const config = await merged(near(), outer?.());
    expect(Object.getPrototypeOf(config)).toBe(Object.prototype);
    expect(config.fixture?.a).toBeUndefined();
    expect(Object.keys(config).every((key) => key === 'fixture')).toBe(true);
  });

  it.each(['constructor', 'prototype'])('a `%s` key throws nothing and leaves the prototype', async (key) => {
    const config = await merged(polluted(key));
    expect(Object.getPrototypeOf(config)).toBe(Object.prototype);
    expect(Object.hasOwn(config, key)).toBe(false);
    expect(config.constructor).toBe(Object);
  });

  it('a level whose prototype carries a component key gives that key no value', async () => {
    const level = Object.create({ fixture: { a: 'inherited' } }) as CckGlobalConfig;
    expect((await merged(level)).fixture).toBeUndefined();
  });

  it('a Leaf under a `__proto__` level reads the built-in default', async () => {
    nearest.set({});
    appNearest.set(polluted());
    await render(Mid);
    expect(read()).toBe('default/default/default/default/-');
  });
});
