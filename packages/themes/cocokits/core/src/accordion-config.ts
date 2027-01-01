import { BOOLEAN_VALUES, type RootOption } from './option-types';
import { rootSize } from './option-helpers';
import { accordionSizeDefaultMode, accordionSizeModes } from './generated/token-modes';
import type { ThemeIconName } from './theme-icons';

/** No token collection holds the Accordion looks, so they are written by hand. */
const ACCORDION_VARIANTS = ['default', 'group', 'basic'] as const;
/** Which side of the label the chevron sits on, in the writing direction; no token collection holds it. */
const ACCORDION_TOGGLE_POSITIONS = ['after', 'before'] as const;

/** The options of the Accordion. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type AccordionOptions = Readonly<{
  /**
   * @cckValue default - Separate items, each with a border.
   * @cckValue group - One box with a line between the items.
   * @cckValue basic - No box; only a line below each item.
   */
  variant: RootOption<typeof ACCORDION_VARIANTS>;
  size: RootOption<typeof accordionSizeModes>;
  /**
   * @cckValue after - The icon follows the label.
   * @cckValue before - The icon comes before the label.
   */
  togglePosition: RootOption<typeof ACCORDION_TOGGLE_POSITIONS>;
  hideToggle: RootOption<typeof BOOLEAN_VALUES>;
  icons: { readonly indicator: ThemeIconName };
}>;

/** The options of the Accordion. */
export const accordionOptions: AccordionOptions = {
  variant: {
    attrName: 'variant',
    values: ACCORDION_VARIANTS,
    default: 'default',
    partNames: ['root'],
    description:
      'Look of the sections: separate bordered items, one bordered group with dividers, or no box and only a line below each item.',
  },
  size: rootSize(accordionSizeModes, accordionSizeDefaultMode, 'Height, padding and text of the triggers.'),
  togglePosition: {
    attrName: 'toggle-position',
    values: ACCORDION_TOGGLE_POSITIONS,
    default: 'after',
    partNames: ['root'],
    description: 'Whether the chevron follows the label or precedes it, in the writing direction.',
  },
  hideToggle: {
    attrName: 'hide-toggle',
    values: BOOLEAN_VALUES,
    default: false,
    partNames: ['root'],
    description: 'Hides the chevron.',
  },
  icons: { indicator: 'chevron-down' },
};
