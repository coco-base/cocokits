import type { Option } from './option-types';
import { themeActiveColorDefaultMode, themeActiveColorModes } from './generated/token-modes';

/** The parts that carry the tone: the icon and the confirm action. */
const TONE_PARTS = ['icon', 'confirm'] as const;

/**
 * The options of the message dialogs (Alert, Confirm, Prompt). The danger look is the tone: the base takes no visual
 * input, so the theme layers offer it on the themed call and the themed template form. Not an interface: an interface
 * has no index signature, which `ThemeConfig` needs.
 */
export type MessageDialogOptions = Readonly<{
  tone: Option<typeof themeActiveColorModes, typeof TONE_PARTS>;
}>;

/** The options of the message dialogs. */
export const messageDialogOptions: MessageDialogOptions = {
  tone: {
    attrName: 'cck-color',
    values: themeActiveColorModes,
    default: themeActiveColorDefaultMode,
    partNames: TONE_PARTS,
    description: 'Color family of the icon and the confirm button; `danger` for an action that cannot be undone.',
  },
};
