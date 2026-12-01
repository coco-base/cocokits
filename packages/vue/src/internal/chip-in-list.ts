import type { InjectionKey } from 'vue';

/**
 * Provided by a Chip List to the chips it renders. A chip that finds it is not standalone: the list moves the focus
 * after a removal, so the chip tracks nothing.
 *
 * @internal
 */
export const CHIP_IN_LIST_KEY: InjectionKey<true> = Symbol('cck-chip-in-list');
