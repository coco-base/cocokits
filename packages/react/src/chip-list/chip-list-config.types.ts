import type { ChipListProps } from './chip-list.types';

/**
 * The config of the Chip list: the defaults that every Chip list below a provider takes for the props it does not
 * set. The keys mean the same as the props.
 */
export type ChipListConfig = Pick<ChipListProps, 'addOnBlur' | 'addOnPaste' | 'delimiter' | 'max'>;

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every Chip list, as the app-wide `chipList` key. */
    readonly chipList?: ChipListConfig | undefined;
  }
}
