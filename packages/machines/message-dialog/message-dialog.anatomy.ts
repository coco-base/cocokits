import { defineAnatomy, type Anatomy, type AnatomyPart } from '@cocokits/shared';

/**
 * Message dialog anatomy: the root inside the shipped Dialog content, an optional icon, the Prompt's field form and
 * the two actions. The header, title, close, body, description and footer are the shipped Dialog parts.
 */
export const messageDialogAnatomy: Anatomy<
  'message-dialog',
  {
    readonly root: AnatomyPart;
    readonly icon: AnatomyPart;
    readonly field: AnatomyPart;
    readonly cancel: AnatomyPart;
    readonly confirm: AnatomyPart;
  }
> = defineAnatomy({
  block: 'message-dialog',
  parts: {
    root: {
      name: 'Root',
      description:
        'The element inside the Dialog content that holds the Dialog header, body and footer. It has no role.',
    },
    icon: {
      name: 'Icon',
      description: 'The decorative box at the start of the Dialog header. Rendered only with an icon.',
    },
    field: {
      name: 'Field',
      description: 'The Prompt only: the `form` around the one Form field. Its submit is the confirm press.',
    },
    cancel: { name: 'Cancel', description: 'The `button` that answers no. Confirm and Prompt only.' },
    confirm: { name: 'Confirm', description: 'The `button` that answers yes, or with the entered value.' },
  },
});
