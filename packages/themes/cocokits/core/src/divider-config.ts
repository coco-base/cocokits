import type { RootOption } from './option-types';
import { rootSize } from './option-helpers';
import { dividerSizeDefaultMode, dividerSizeModes } from './generated/token-modes';

/** The strength of the line is a border color, not an Active Color family, so no token collection holds it. */
const DIVIDER_COLORS = ['light', 'default', 'dark'] as const;

/** The options of the Divider. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type DividerOptions = Readonly<{
  size: RootOption<typeof dividerSizeModes>;
  /**
   * @cckValue light - A weak line.
   * @cckValue default - The normal line.
   * @cckValue dark - A strong line.
   */
  color: RootOption<typeof DIVIDER_COLORS>;
}>;

/** The options of the Divider. */
export const dividerOptions: DividerOptions = {
  size: rootSize(dividerSizeModes, dividerSizeDefaultMode, 'Thickness of the line.'),
  color: {
    attrName: 'color',
    values: DIVIDER_COLORS,
    default: 'default',
    partNames: ['root'],
    description: 'Strength of the line: a light, the default or a dark border color.',
  },
};
