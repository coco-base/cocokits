import { type AvatarComponentsConfig, avatarComponents } from './avatar-config';
import { type NoOptionsComponentsConfig, noOptionsComponents } from './no-options-config';

/** The components whose options one config file declares together: the Avatar family and those with no options. */
export type ComponentGroupsConfig = AvatarComponentsConfig & NoOptionsComponentsConfig;

/** The options of those components, spread into the theme config. */
export const componentGroups: ComponentGroupsConfig = { ...avatarComponents, ...noOptionsComponents };
