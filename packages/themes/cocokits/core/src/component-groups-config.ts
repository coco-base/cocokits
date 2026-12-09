import { type AvatarComponentsConfig, avatarComponents } from './avatar-config';
import { type ToggleComponentsConfig, toggleComponents } from './toggle-config';

/** The components whose options one config file declares together: the Avatar family, the Toggle and its group. */
export type ComponentGroupsConfig = AvatarComponentsConfig & ToggleComponentsConfig;

/** The options of those components, spread into the theme config. */
export const componentGroups: ComponentGroupsConfig = { ...avatarComponents, ...toggleComponents };
