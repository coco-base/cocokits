import type { RootOption } from './option-types';
import type { ThemeIconName } from './theme-icons';

/** Which side of the label the indicator sits on, in the writing direction; no token collection holds it. */
const COLLAPSIBLE_TOGGLE_POSITIONS = ['after', 'before'] as const;

/** The options of the Collapsible. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type CollapsibleOptions = Readonly<{
  /**
   * @cckValue after - The icon follows the label.
   * @cckValue before - The icon comes before the label.
   */
  togglePosition: RootOption<typeof COLLAPSIBLE_TOGGLE_POSITIONS>;
  icons: { readonly indicator: ThemeIconName };
}>;

/** The options of the Collapsible. */
export const collapsibleOptions: CollapsibleOptions = {
  togglePosition: {
    attrName: 'toggle-position',
    values: COLLAPSIBLE_TOGGLE_POSITIONS,
    default: 'after',
    partNames: ['root'],
    description: 'Whether the indicator follows the label or precedes it, in the writing direction.',
  },
  icons: { indicator: 'chevron-down' },
};
