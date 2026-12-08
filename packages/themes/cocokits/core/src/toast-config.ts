import type { ViewportOption } from './option-types';

/** Where the Toast viewport sits on the screen: the block edge, then the inline edge or the middle. */
const TOAST_PLACEMENTS = ['top-start', 'top-center', 'top-end', 'bottom-start', 'bottom-center', 'bottom-end'] as const;

/** The options of the Toast. Not an interface: an interface has no index signature, which `ThemeConfig` needs. */
export type ToastOptions = Readonly<{ placement: ViewportOption<typeof TOAST_PLACEMENTS> }>;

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
