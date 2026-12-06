import {
  computed,
  inject,
  provide,
  toValue,
  type App,
  type ComputedRef,
  type InjectionKey,
  type MaybeRefOrGetter,
} from 'vue';
import { mergeComponentConfig } from '@cocokits/shared';

/**
 * The app-wide configuration: `locale` and one key per component. A component adds its key by declaration
 * merging, so a wrong key or value is a type error.
 *
 * @example
 * provideConfig({ locale: 'de-DE', tabs: { activationMode: 'manual' } }, app);
 */
export interface GlobalConfig {
  /** The locale for numbers, dates and texts. When not set, it is `'en-US'`. */
  readonly locale?: string | undefined;
}

/** The names of the component keys of {@link GlobalConfig}: every key but `locale`. */
export type ComponentConfigKey = Exclude<keyof GlobalConfig, 'locale'>;

/** The config type a component added under `K`. */
export type ComponentConfigOf<K extends ComponentConfigKey> = NonNullable<GlobalConfig[K]>;

/** The built-in locale. */
const DEFAULT_LOCALE = 'en-US';

/** Getter of the app-wide configs, from the nearest provider outwards. @internal */
const CONFIG_KEY: InjectionKey<() => readonly GlobalConfig[]> = Symbol('cck-config');

/**
 * Sets the app-wide configuration for the app or for a subtree. It merges over the configuration of an outer call:
 * the nearest value of each key wins.
 *
 * @example
 * // main.ts
 * provideConfig({ locale: 'de-DE' }, app);
 *
 * @param config - The config, a ref or a getter (a changed value reaches the mounted components).
 * @param app - The app to provide it on. Omit it to provide for the component calling this in `setup`.
 */
export function provideConfig(config: MaybeRefOrGetter<GlobalConfig>, app?: App): void {
  const parent = app ? app.runWithContext(() => inject(CONFIG_KEY, undefined)) : inject(CONFIG_KEY, undefined);
  const chain = (): readonly GlobalConfig[] => [toValue(config), ...(parent?.() ?? [])];
  if (app) app.provide(CONFIG_KEY, chain);
  else provide(CONFIG_KEY, chain);
}

/**
 * Resolves the locale: the own value, then the nearest app-wide `locale`, then `'en-US'`. Call it in `setup`. It
 * reads no browser global, so the server and the first client render agree.
 *
 * @param locale - The own `locale` of the component, if it has one; `undefined` defers.
 * @returns A computed locale; never throws without a provider.
 */
export function useLocale(locale?: MaybeRefOrGetter<string | undefined>): ComputedRef<string> {
  const global = inject(CONFIG_KEY, undefined);
  return computed(
    () => toValue(locale) ?? global?.().find((entry) => entry.locale !== undefined)?.locale ?? DEFAULT_LOCALE,
  );
}

/** What {@link createComponentConfig} returns. */
export interface ComponentConfig<C extends object> {
  /** Sets the config of the component for the subtree of the calling component. It merges over an outer one. */
  readonly provideConfig: (config: MaybeRefOrGetter<Partial<C>>) => void;
  /** Resolves the config of one component instance by the precedence rule. Call it in `setup`. */
  readonly useConfig: (instanceValues?: MaybeRefOrGetter<Partial<C> | undefined>) => ComputedRef<C>;
}

/**
 * Makes the provider and the reader of the config of one component. For each key the first level that sets it wins:
 * the instance values, the per-component providers from the nearest outwards, the app-wide providers (their key for
 * this component), the defaults. `labels` merges one text at a time; any other value is replaced as a whole.
 *
 * @internal
 * @param componentName - The key of the component in {@link GlobalConfig}; the name must be declared by merging.
 * @param defaults - The built-in defaults.
 * @returns The per-component provider and the reader.
 */
export function createComponentConfig<K extends ComponentConfigKey>(
  componentName: K,
  defaults: ComponentConfigOf<K>,
): ComponentConfig<ComponentConfigOf<K>> {
  type C = ComponentConfigOf<K>;
  const key: InjectionKey<() => readonly Partial<C>[]> = Symbol(`cck-${componentName}-config`);
  return {
    provideConfig(config) {
      const parent = inject(key, undefined);
      provide(key, () => [toValue(config), ...(parent?.() ?? [])]);
    },
    useConfig(instanceValues) {
      const own = inject(key, undefined);
      const global = inject(CONFIG_KEY, undefined);
      return computed<C>(() =>
        mergeComponentConfig(
          defaults,
          toValue(instanceValues),
          ...(own?.() ?? []),
          ...(global?.().map((entry) => entry[componentName] as Partial<C> | undefined) ?? []),
        ),
      );
    },
  };
}
