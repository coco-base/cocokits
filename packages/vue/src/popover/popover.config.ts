import { createComponentConfig } from '@cocokits/vue-core';
import type { OverlayAlign, OverlaySide } from '@cocokits/cdk/positioning';

/**
 * The defaults of every Popover below the provider. A prop of the `PopoverContent` wins over it, and it wins over
 * the app-wide `popover` key.
 */
export interface PopoverConfig {
  /**
   * The side of the trigger the content opens on.
   *
   * @defaultValue 'bottom'
   */
  readonly side?: OverlaySide | undefined;
  /**
   * How the content lines up along the edge of the trigger. It moves the popup, not its text.
   *
   * @defaultValue 'center'
   */
  readonly align?: OverlayAlign | undefined;
}

declare module '@cocokits/vue-core' {
  interface GlobalConfig {
    /** The defaults of the Popover. */
    readonly popover?: PopoverConfig | undefined;
  }
}

const DEFAULTS: PopoverConfig = { side: 'bottom', align: 'center' };

const popover = createComponentConfig('popover', DEFAULTS);

/**
 * Sets the defaults of every Popover below the calling component. It merges over an outer call: the nearest value of
 * each key wins. Call it in `setup`.
 *
 * @param config - The defaults, a ref or a getter (a changed value reaches the mounted Popovers).
 * @example
 * providePopoverConfig({ align: 'start' });
 */
export const providePopoverConfig = popover.provideConfig;

/**
 * Resolves the config of one Popover: its own values, the providers, the app-wide `popover` key, the defaults.
 *
 * @internal
 */
export const usePopoverConfig = popover.useConfig;
