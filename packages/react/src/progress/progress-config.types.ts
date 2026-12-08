import type { ProgressRootProps } from './progress.types';

/**
 * The config of the Progress: the defaults that every Progress below a provider takes for the props it does not set.
 * The key means the same as the prop of `Progress.Root`.
 */
export type ProgressConfig = Pick<ProgressRootProps, 'format'>;

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every Progress, as the app-wide `progress` key. */
    readonly progress?: ProgressConfig | undefined;
  }
}
