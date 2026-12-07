import type { ChipProps } from './chip.types';

/**
 * The config of the Chip: the defaults that every Chip below a provider takes for the props it does not set. The
 * key means the same as the prop.
 */
export type ChipConfig = Pick<ChipProps, 'labels'>;

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every Chip, as the app-wide `chip` key. */
    readonly chip?: ChipConfig | undefined;
  }
}
