import type { InjectionKey, Ref } from 'vue';

/**
 * What a component around a Select gives it when it keeps the value of the Select.
 *
 * @internal
 */
export interface SelectHost {
  /**
   * The value: the Select keeps none of its own. It is no form value, so a form reset leaves it as it is.
   */
  readonly value: Readonly<Ref<unknown>>;
}

/**
 * Injection key of the component around a Select that keeps its value. Not exported from any entry point.
 *
 * @internal
 */
export const SELECT_HOST_KEY: InjectionKey<SelectHost> = Symbol('cck-select-host');
