import { defineAnatomy, type Anatomy, type AnatomyPart } from '@cocokits/shared';

/** File upload anatomy: a root that holds the native file input, the author's triggers and the dropzones. */
export const fileUploadAnatomy: Anatomy<
  'file-upload',
  {
    readonly root: AnatomyPart;
    readonly input: AnatomyPart;
    readonly trigger: AnatomyPart;
    readonly dropzone: AnatomyPart;
  }
> = defineAnatomy({
  block: 'file-upload',
  parts: {
    root: {
      name: 'Root',
      description:
        'The `group`. It holds the value (a list of files), checks every incoming file against `accept`, `maxSize` and `maxFiles`, and renders the form facts as `data-*`. A Label inside a form field, `aria-label` or `aria-labelledby` names it.',
    },
    input: {
      name: 'Input',
      description:
        'The native `input type="file"`: the form value. The root renders it after its content; it is out of the tab order, hidden from assistive technology and visually hidden. Never write it and never style it.',
    },
    trigger: {
      name: 'Trigger',
      description:
        'A native button that opens the file dialog. The author renders it with a Button. Disabled root: natively disabled. Read-only root: still focusable, `aria-disabled`, opens nothing.',
    },
    dropzone: {
      name: 'Dropzone',
      description:
        'An area that takes dropped files and reports a drag over it as `data-dragging` and `data-drag-reject`. It has no role and is not focusable: a Trigger inside it is the way without dragging.',
    },
  },
});
