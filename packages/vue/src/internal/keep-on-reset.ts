import type { InjectionKey } from 'vue';

/**
 * Provided by a component around a Select whose value is not a form value: a form reset leaves the Select as it is.
 *
 * @internal
 */
export const KEEP_ON_RESET_KEY: InjectionKey<true> = Symbol('cck-keep-on-reset');
