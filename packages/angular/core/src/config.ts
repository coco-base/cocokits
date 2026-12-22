import { InjectionToken, LOCALE_ID, computed, inject, isSignal, type Provider, type Signal } from '@angular/core';
import { mergeComponentConfig } from '@cocokits/shared';

/**
 * The app-wide configuration: the `locale` and one key per component, each holding that component's config
 * (for example `tabs`). A component adds its key by declaration merging, so a wrong key or value is a type error.
 *
 * @example
 * declare module '@cocokits/angular-core' {
 *   interface CckGlobalConfig {
 *     tabs?: CckTabsConfig;
 *   }
 * }
 */
export interface CckGlobalConfig {
  /**
   * The BCP 47 language tag the components format numbers and dates with and write their texts for.
   * @defaultValue The `LOCALE_ID` of Angular
   */
  readonly locale?: string | undefined;
}

/** The app-wide config of the nearest provider, already merged over the providers above it. @internal */
export const CCK_CONFIG: InjectionToken<CckGlobalConfig | Signal<CckGlobalConfig>> = new InjectionToken<
  CckGlobalConfig | Signal<CckGlobalConfig>
>('CCK_CONFIG');

/** The config type of a component key of {@link CckGlobalConfig}. */
type ConfigOf<K extends keyof CckGlobalConfig> = NonNullable<CckGlobalConfig[K]>;

function read<T>(value: T | Signal<T> | null | undefined): T | undefined {
  if (value === null || value === undefined) return undefined;
  return isSignal(value) ? value() : value;
}

/** Keys that name no component and could reach a prototype; a level's value under them is never read. */
const UNSAFE_KEYS: ReadonlySet<string> = new Set(['__proto__', 'constructor', 'prototype']);

/** The own value of a level; an inherited property never counts. */
function ownValue(level: Readonly<Record<string, object | undefined>>, key: string): object | undefined {
  return Object.hasOwn(level, key) ? level[key] : undefined;
}

/** Merges two app-wide configs key by key: the nearest wins; a component key merges as a component config. */
function mergeGlobal(nearest: CckGlobalConfig | undefined, outer: CckGlobalConfig | undefined): CckGlobalConfig {
  const near = (nearest ?? {}) as Readonly<Record<string, object | undefined>>;
  const far = (outer ?? {}) as Readonly<Record<string, object | undefined>>;
  const result: Record<string, unknown> = {};
  for (const key of new Set([...Object.keys(far), ...Object.keys(near)])) {
    if (UNSAFE_KEYS.has(key)) continue;
    const value =
      key === 'locale'
        ? (ownValue(near, key) ?? ownValue(far, key))
        : mergeComponentConfig<object>({}, ownValue(near, key), ownValue(far, key));
    if (value !== undefined) result[key] = value;
  }
  return result;
}

/**
 * Provides the app-wide config: the `locale` and the config of any component, by component key. It merges over the
 * provider above it, key by key. A config a component sets on its own instance or through its own provider wins
 * over it.
 *
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider, for the app config or the `providers` of a component.
 * @example
 * provideCckConfig({ locale: 'de-DE', tabs: { preserveContent: true } })
 */
export function provideCckConfig(config: CckGlobalConfig | Signal<CckGlobalConfig>): Provider {
  return {
    provide: CCK_CONFIG,
    useFactory: () => {
      const parent = inject(CCK_CONFIG, { optional: true, skipSelf: true });
      return computed(() => mergeGlobal(read(config), read(parent)));
    },
  };
}

/**
 * The locale for the current injector: the nearest app-wide `locale`, else the `LOCALE_ID` of Angular.
 * Call it in an injection context.
 *
 * @returns The locale, as a signal that follows a `Signal` app-wide config.
 */
export function injectLocale(): Signal<string> {
  const app = inject(CCK_CONFIG, { optional: true });
  const fallback = inject(LOCALE_ID);
  return computed(() => read(app)?.locale ?? fallback);
}

/**
 * Makes a per-component provider: gives a config for the components below it, merged key by key over the same token
 * of the provider above. A component exports it as `provideCck<Name>Config`.
 *
 * @param token - The token of the component, `CCK_<NAME>_CONFIG`.
 * @param config - The config, or a `Signal` of it when it can change while the app runs.
 * @returns The provider.
 * @internal
 */
export function provideComponentConfig<C extends object>(
  token: InjectionToken<C | Signal<C>>,
  config: Partial<C> | Signal<Partial<C>>,
): Provider {
  return {
    provide: token,
    useFactory: () => {
      const parent = inject(token, { optional: true, skipSelf: true });
      return computed(() => mergeComponentConfig<Partial<C>>({}, read(config), read(parent)));
    },
  };
}

/**
 * Reads the config of a component by the precedence rule: the instance values, the nearest per-component provider
 * and the ones above it, the app-wide providers (the key of the component), then the built-in defaults. Call it
 * in an injection context.
 *
 * @param componentName - The key of the component in {@link CckGlobalConfig}; a name no `declare module` added is a type error.
 * @param token - The per-component token.
 * @param defaults - The built-in defaults, the lowest level.
 * @param instanceValues - The values set on the instance, read when the config is read; `undefined` values do not count.
 * @returns The config, as a signal.
 * @internal
 */
export function injectComponentConfig<K extends keyof CckGlobalConfig, D extends ConfigOf<K>>(
  componentName: K,
  token: InjectionToken<ConfigOf<K> | Signal<ConfigOf<K>>>,
  defaults: D,
  instanceValues?: () => Partial<ConfigOf<K>>,
): Signal<D> {
  const provided = inject(token, { optional: true });
  const app = inject(CCK_CONFIG, { optional: true });
  return computed(() =>
    mergeComponentConfig<D>(
      defaults,
      instanceValues?.() as Partial<D> | undefined,
      read(provided) as Partial<D> | undefined,
      read(app)?.[componentName] as Partial<D> | undefined,
    ),
  );
}
