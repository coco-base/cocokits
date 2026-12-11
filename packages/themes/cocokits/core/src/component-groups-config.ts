import { type AvatarComponentsConfig, avatarComponents } from './avatar-config';
import { type NoOptionsComponentsConfig, noOptionsComponents } from './no-options-config';
import { type ToggleComponentsConfig, toggleComponents } from './toggle-config';

/**
 * The components whose options one config file declares together: the Avatar family, those with no options, the
 * Toggle and its group.
 */
export type ComponentGroupsConfig = AvatarComponentsConfig & NoOptionsComponentsConfig & ToggleComponentsConfig;

/** The options of those components, spread into the theme config. */
export const componentGroups: ComponentGroupsConfig = {
  ...avatarComponents,
  ...noOptionsComponents,
  ...toggleComponents,
};
