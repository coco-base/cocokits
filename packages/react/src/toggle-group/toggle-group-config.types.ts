import type { ToggleGroupProps } from './toggle-group.types';

/**
 * The config of the Toggle group: the defaults that every ToggleGroup below a provider takes for the props it does
 * not set. The key means the same as the prop. `loop` is not a key.
 */
export type ToggleGroupConfig = Pick<ToggleGroupProps, 'disallowEmpty'>;

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every Toggle group, as the app-wide `toggleGroup` key. */
    readonly toggleGroup?: ToggleGroupConfig | undefined;
  }
}
