import type { PopoverContentProps } from './popover.types';

/**
 * The config of the Popover: the defaults that every Popover below a provider takes for the props it does not set.
 * Both keys are read by `Popover.Content` and mean the same as its props.
 */
export type PopoverConfig = Pick<PopoverContentProps, 'side' | 'align'>;

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every Popover, as the app-wide `popover` key. */
    readonly popover?: PopoverConfig | undefined;
  }
}
