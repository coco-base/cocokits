import { defineComponent, h, type VNode } from 'vue';
import { provideConfig, type GlobalConfig } from '@cocokits/vue-core';

/** The levels a component config key can come from, from the lowest: the built-in default wins last. */
export const LEVELS = ['default', 'app-wide', 'per-component', 'instance'] as const;
export type Level = (typeof LEVELS)[number];

/** The value each level sets for one key. Each differs from the one below it, so a wrong winner shows. */
export interface LevelValues<V> {
  readonly app: V;
  readonly provider: V;
  readonly instance: V;
}

/** What each level reads, by level. */
export type Expected<R> = Readonly<Record<Level, R>>;

/** One key of a config test: its values per level, the instance props that carry it and what it must read. */
export interface KeyCase<V, R = string> {
  readonly key: string;
  readonly values: LevelValues<V>;
  readonly expected: Expected<R>;
}

/** The values that are set at a level: every level below it sets its value too. */
export function setAt<V>(level: Level, values: LevelValues<V>): { app?: V; provider?: V; instance?: V } {
  if (level === 'default') return {};
  if (level === 'app-wide') return { app: values.app };
  if (level === 'per-component') return { app: values.app, provider: values.provider };
  return values;
}

/** A component that calls `use` in `setup`, then renders the content. */
export function providing(use: () => void, content: () => VNode | VNode[]): VNode {
  return h(
    defineComponent({
      setup() {
        use();
        return content;
      },
    }),
  );
}

/**
 * Wraps the content in the levels above the instance: the app-wide provider, then the per-component provider.
 *
 * @param options - The component key of the app-wide config, the per-component provider, the values to provide.
 * @returns A render function for `mountView`.
 */
export function withLevels<C extends object>(options: {
  readonly componentKey: keyof GlobalConfig;
  readonly provide: (config: C) => void;
  readonly app?: C | undefined;
  readonly provider?: C | undefined;
  readonly content: () => VNode | VNode[];
}): () => VNode | VNode[] {
  const { app, provider, content } = options;
  const inner = (): VNode | VNode[] =>
    provider
      ? providing(() => {
          options.provide(provider);
        }, content)
      : content();
  return () =>
    app
      ? providing(() => {
          provideConfig({ [options.componentKey]: app });
        }, inner)
      : inner();
}
