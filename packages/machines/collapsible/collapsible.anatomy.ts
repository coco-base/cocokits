import { defineAnatomy, type Anatomy, type AnatomyPart } from '@cocokits/shared';

/** Collapsible anatomy: a root around a trigger (which may end with an indicator) and one content. */
export const collapsibleAnatomy: Anatomy<
  'collapsible',
  {
    readonly root: AnatomyPart;
    readonly trigger: AnatomyPart;
    readonly indicator: AnatomyPart;
    readonly content: AnatomyPart;
  }
> = defineAnatomy({
  block: 'collapsible',
  parts: {
    root: {
      name: 'Root',
      description: 'The root. It groups the parts and holds the open state; it has no role.',
    },
    trigger: {
      name: 'Trigger',
      description:
        'The disclosure button that shows and hides the content. It may sit anywhere inside the root, and a root ' +
        'may hold several.',
    },
    indicator: {
      name: 'Indicator',
      description:
        'Decorative and optional: the icon that shows whether the content is open. You write it inside the trigger; ' +
        'it shows its own content, else the icon of the theme.',
    },
    content: {
      name: 'Content',
      description:
        'The block that is shown and hidden. It stays in the DOM with `hidden` while closed. The base writes ' +
        '`--collapsible-content-height` and `--collapsible-content-width` on it after each change, for the open and ' +
        'close animation.',
    },
  },
});
