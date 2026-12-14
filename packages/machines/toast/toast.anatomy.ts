import { defineAnatomy, type Anatomy, type AnatomyPart } from '@cocokits/shared';

/**
 * Toast anatomy: the viewport that holds the toasts, and per toast a root, an icon, a title, a description, one action
 * and a close button. The viewport and the two live regions sit in the toast layer, one element in the top layer
 * that is not a part.
 */
export const toastAnatomy: Anatomy<
  'toast',
  {
    readonly viewport: AnatomyPart;
    readonly root: AnatomyPart;
    readonly icon: AnatomyPart;
    readonly title: AnatomyPart;
    readonly description: AnatomyPart;
    readonly action: AnatomyPart;
    readonly close: AnatomyPart;
  }
> = defineAnatomy({
  block: 'toast',
  parts: {
    viewport: {
      name: 'Viewport',
      description:
        'The `region` landmark that holds the toasts. Focus reaches it with the hotkey. It sits in the top layer, above a modal dialog that is open.',
    },
    root: {
      name: 'Root',
      description:
        'One toast: a non-modal `dialog` that never takes focus when it appears. Over the limit it is hidden and inert.',
    },
    icon: {
      name: 'Icon',
      description:
        'The icon before the text: the registered icon named by the `icon` of the toast, or your own content. Hidden from screen readers, so the meaning must be in the text.',
    },
    title: { name: 'Title', description: 'The short name of the message.' },
    description: { name: 'Description', description: 'The text of the message.' },
    action: { name: 'Action', description: 'The one thing the user can do about the message. It closes the toast.' },
    close: { name: 'Close', description: 'A `button` that closes the toast.' },
  },
});
