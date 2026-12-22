'use client';

import { createContext, useContext, useState, type Context, type ReactElement, type ReactNode } from 'react';
import { mergeComponentConfig } from '@cocokits/shared';

/** The locale used when no level sets one. A fixed value: no browser language is read, so server and client agree. */
const DEFAULT_LOCALE = 'en-US';

/**
 * The app-wide config: `locale` and one key per component, grouped by component. A component entry adds its key by
 * declaration merging, so the key and its value are typed:
 *
 * @example
 * declare module '@cocokits/react-core' {
 *   interface GlobalConfig {
 *     readonly tabs?: TabsConfig;
 *   }
 * }
 */
export interface GlobalConfig {
  /** The locale for numbers, dates and texts, such as `'de-DE'`. When not set, `'en-US'`. */
  readonly locale?: string | undefined;
}

/** Props of {@link ConfigProvider}: every key of {@link GlobalConfig}, merged keys included, plus `children`. */
export type ConfigProviderProps = GlobalConfig & {
  /** The subtree that reads the config. */
  readonly children?: ReactNode;
};

/** What the nearest app-wide provider gives, already merged over the ones above it. @internal */
export const GlobalConfigContext: Context<GlobalConfig> = createContext<GlobalConfig>({});

const isPlainObject = (value: unknown): value is Readonly<Record<string, unknown>> =>
  typeof value === 'object' && value !== null && Object.getPrototypeOf(value) === Object.prototype;

/**
 * Whether two config values are equal as data: objects compare key by key, down to `depth` levels (config, then
 * `labels`); functions and arrays compare by reference.
 */
function sameConfig(a: unknown, b: unknown, depth: number): boolean {
  if (Object.is(a, b)) return true;
  if (depth === 0 || !isPlainObject(a) || !isPlainObject(b)) return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length && keys.every((key) => key in b && sameConfig(a[key], b[key], depth - 1))
  );
}

/**
 * Gives back the previous value while the new one is equal to it as data, so a provider that re-renders with a new
 * but equal props object does not change its context value (and does not re-render its consumers).
 */
function useStableConfig<T>(next: T): T {
  const [stable, setStable] = useState(next);
  if (stable === next || sameConfig(stable, next, 3)) return stable;
  setStable(next);
  return next;
}

/** Merges the config of a provider over the level above it, key by key (a nested provider keeps what it leaves out). */
function mergeOver<C extends object>(config: Partial<C>, outer: Partial<C> | undefined): Partial<C> {
  return mergeComponentConfig<Partial<C>>({}, config, outer);
}

/**
 * Gives the app-wide config for the app or a subtree: `locale` and one key per component, such as `tabs`. A provider
 * inside another one takes each key it leaves out from the one above, and a component key merges key by key; its
 * `labels` merge one text at a time, and a function (such as an item config) is replaced as a whole. A component
 * reads its key below its own provider and its own props. It renders no element.
 *
 * In Next.js, give a config that holds a function from a client module.
 *
 * @example
 * <ConfigProvider locale="de-DE" tabs={{ activationMode: 'manual' }}>
 *   <App />
 * </ConfigProvider>
 * @param props - The config keys and the subtree.
 * @returns The children inside the provider.
 */
export function ConfigProvider({ children, ...config }: ConfigProviderProps): ReactElement {
  const outer = useContext(GlobalConfigContext);
  const merged = useStableConfig(mergeConfigs(config, outer));
  return <GlobalConfigContext value={merged}>{children}</GlobalConfigContext>;
}

/**
 * Merges the config of one app-wide provider over the one above, per key: a component key merges, a scalar wins. It
 * reads and writes own keys only, so a key such as `__proto__` or `constructor` never reaches a prototype.
 */
function mergeConfigs(config: GlobalConfig, outer: GlobalConfig): GlobalConfig {
  const result: Record<string, unknown> = {};
  const near = config as Readonly<Record<string, unknown>>;
  const far = outer as Readonly<Record<string, unknown>>;
  for (const key of new Set([...Object.keys(near), ...Object.keys(far)])) {
    const nearValue = ownValue(near, key);
    const farValue = ownValue(far, key);
    const value =
      isPlainObject(nearValue) || isPlainObject(farValue)
        ? mergeOver(objectOf(nearValue), objectOf(farValue))
        : (nearValue ?? farValue);
    if (value !== undefined)
      Object.defineProperty(result, key, { value, enumerable: true, writable: true, configurable: true });
  }
  return result;
}

const ownValue = (record: Readonly<Record<string, unknown>>, key: string): unknown =>
  Object.hasOwn(record, key) ? record[key] : undefined;

const objectOf = (value: unknown): Partial<Record<string, unknown>> => (isPlainObject(value) ? value : {});

/**
 * Reads the locale: the `locale` argument (an instance value), else the nearest app-wide provider that sets one, else
 * `'en-US'`. It reads no browser language, so the server render and the first client render agree.
 *
 * @param locale - The instance `locale` of the component, when it has one.
 * @returns A BCP 47 language tag.
 */
export function useLocale(locale?: string): string {
  const appLocale = useContext(GlobalConfigContext).locale;
  return locale ?? appLocale ?? DEFAULT_LOCALE;
}

/** The `children` of a per-component provider. */
export interface ComponentConfigChildren {
  /**
   * The subtree that reads the config. When not set, nothing renders.
   *
   * @example
   * <TabsConfigProvider activationMode="manual">
   *   <App />
   * </TabsConfigProvider>
   */
  readonly children?: ReactNode;
}

/** A per-component provider: the keys of the config `C` as props, and `children`. It renders no element. */
export type ComponentConfigProvider<C extends object> = (props: Partial<C> & ComponentConfigChildren) => ReactElement;

/**
 * What {@link createComponentConfig} returns for the config type `C` whose defaults hold the keys `K`: those keys are
 * always set in the result.
 */
export interface ComponentConfigTools<C extends object, K extends keyof C> {
  /** The per-component provider: the keys of the config as props. It renders no element. */
  readonly ConfigProvider: ComponentConfigProvider<C>;
  /**
   * Reads the config of one component: the instance values, then the per-component providers from the nearest
   * outwards, then the app-wide provider, then the built-in defaults.
   */
  readonly useConfig: (instanceValues?: Partial<C>) => C & { readonly [P in K]-?: NonNullable<C[P]> };
}

/**
 * Makes the config tools of one component. The name is a key of {@link GlobalConfig} (a `declare module` of the
 * component adds it), and the type of the defaults is checked against the declared type of that key.
 *
 * @internal
 * @param componentName - The key of the component in the app-wide config (its anatomy block in camelCase).
 * @param defaults - The built-in defaults, the lowest level.
 * @returns The per-component provider and the reader hook.
 */
export function createComponentConfig<K extends keyof GlobalConfig, D extends NonNullable<GlobalConfig[K]>>(
  componentName: K,
  defaults: D,
): ComponentConfigTools<NonNullable<GlobalConfig[K]>, keyof D & keyof NonNullable<GlobalConfig[K]>> {
  type C = NonNullable<GlobalConfig[K]>;
  const ComponentContext: Context<Partial<C> | undefined> = createContext<Partial<C> | undefined>(undefined);

  function ComponentConfigProvider({ children, ...config }: Partial<C> & ComponentConfigChildren): ReactElement {
    const outer = useContext(ComponentContext);
    const merged = useStableConfig(mergeOver<C>(config as unknown as Partial<C>, outer));
    return <ComponentContext value={merged}>{children}</ComponentContext>;
  }

  type Result = C & { readonly [P in keyof D & keyof C]-?: NonNullable<C[P]> };
  function useConfig(instanceValues?: Partial<C>): Result {
    const provided = useContext(ComponentContext);
    const global = useContext(GlobalConfigContext)[componentName] as Partial<C> | undefined;
    type Level = Partial<Result> | undefined;
    return mergeComponentConfig<Result>(
      defaults as unknown as Result,
      instanceValues as Level,
      provided as Level,
      global as Level,
    );
  }

  return { ConfigProvider: ComponentConfigProvider, useConfig };
}
