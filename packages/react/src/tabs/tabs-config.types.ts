import type { TabsContentProps, TabsRootProps } from './tabs.types';

/**
 * The config of the Tabs: the defaults that every Tabs below a provider takes for the props it does not set.
 * `activationMode` is read by `Tabs.Root`; `forceMount` by every `Tabs.Content`. The keys mean the same as the props.
 */
export interface TabsConfig extends Pick<TabsRootProps, 'activationMode'>, Pick<TabsContentProps, 'forceMount'> {}

declare module '@cocokits/react-core' {
  interface GlobalConfig {
    /** The config of every Tabs, as the app-wide `tabs` key. */
    readonly tabs?: TabsConfig | undefined;
  }
}
