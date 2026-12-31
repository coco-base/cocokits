import type { ViewportOption } from './option-types';

/** Where the Toast viewport sits on the screen: the block edge, then the inline edge or the middle. */
const TOAST_PLACEMENTS = ['top-start', 'top-center', 'top-end', 'bottom-start', 'bottom-center', 'bottom-end'] as const;

/** The options of the Toast. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type ToastOptions = Readonly<{
  /**
   * @cckValue top-start - The start of the top edge of the screen.
   * @cckValue top-center - The middle of the top edge of the screen.
   * @cckValue top-end - The end of the top edge of the screen.
   * @cckValue bottom-start - The start of the bottom edge of the screen.
   * @cckValue bottom-center - The middle of the bottom edge of the screen.
   * @cckValue bottom-end - The end of the bottom edge of the screen.
   */
  placement: ViewportOption<typeof TOAST_PLACEMENTS>;
}>;

/** The options of the Toast. */
export const toastOptions: ToastOptions = {
  placement: {
    attrName: 'placement',
    values: TOAST_PLACEMENTS,
    default: 'bottom-end',
    partNames: ['viewport'],
    description: 'Where the viewport sits on the screen. It only places the viewport.',
  },
};
