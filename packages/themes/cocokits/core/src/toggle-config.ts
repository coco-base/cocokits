import type { OptionalOption, RootOption } from './option-types';
import { inheritable, rootSize } from './option-helpers';
import {
  type ThemeActiveColorMode,
  themeActiveColorModes,
  toggleSizeDefaultMode,
  toggleSizeModes,
} from './generated/token-modes';

/** No token collection holds the variants, so they are written by hand. */
const TOGGLE_VARIANTS = ['outline', 'basic'] as const;

/** The look of the group itself: outline buttons that touch with no box, or the Toggles in one box. */
const TOGGLE_GROUP_VARIANTS = ['joined', 'segmented'] as const;

/** A Toggle is neutral until the author picks a family; the type makes a value that is not a mode an error. */
const TOGGLE_DEFAULT_COLOR: ThemeActiveColorMode = 'neutral';

/** The options of the Toggle. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type ToggleOptions = Readonly<{
  /**
   * @cckValue outline - A border.
   * @cckValue basic - No border, and no fill until it is hovered or pressed.
   */
  variant: RootOption<typeof TOGGLE_VARIANTS>;
  color: RootOption<typeof themeActiveColorModes>;
  size: RootOption<typeof toggleSizeModes>;
}>;

/**
 * `color` and `size` are inherited by the Toggles of a group; `variant` is the group's own look (never passed down:
 * the Toggle `variant` has other values). The box and the layout are CSS on its own attributes.
 */
export type ToggleGroupOptions = Readonly<{
  /**
   * @cckValue joined - The buttons touch, with no box around them.
   * @cckValue segmented - The buttons are in one box.
   */
  variant: RootOption<typeof TOGGLE_GROUP_VARIANTS>;
  color: OptionalOption<typeof themeActiveColorModes>;
  size: OptionalOption<typeof toggleSizeModes>;
}>;

/** The options of the Toggle. */
export const toggleOptions: ToggleOptions = {
  variant: {
    attrName: 'variant',
    values: TOGGLE_VARIANTS,
    default: 'outline',
    partNames: ['root'],
    description: 'Look of the button: a bordered button, or no border and no fill at rest.',
  },
  color: {
    attrName: 'cck-color',
    values: themeActiveColorModes,
    default: TOGGLE_DEFAULT_COLOR,
    partNames: ['root'],
    description: 'Color family of the pressed state.',
  },
  size: rootSize(toggleSizeModes, toggleSizeDefaultMode, 'Height, padding and icon size.'),
};

/** The options of the Toggle group. */
export const toggleGroupOptions: ToggleGroupOptions = {
  variant: {
    attrName: 'variant',
    values: TOGGLE_GROUP_VARIANTS,
    default: 'joined',
    partNames: ['root'],
    description: 'Look of the group: outline buttons that touch with no box, or the Toggles in one box.',
  },
  color: inheritable('cck-color', themeActiveColorModes, 'Color family of its Toggles that set none of their own.'),
  size: inheritable('size', toggleSizeModes, 'Size of its box and of its Toggles that set none of their own.'),
};

/** The Toggle and the Toggle group as one entry of the theme config, so `theme-config.ts` stays a short join. */
export type ToggleComponentsConfig = Readonly<{ toggle: ToggleOptions; 'toggle-group': ToggleGroupOptions }>;

/** The options of the Toggle and the Toggle group, spread into the theme config. */
export const toggleComponents: ToggleComponentsConfig = { toggle: toggleOptions, 'toggle-group': toggleGroupOptions };
