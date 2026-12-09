import { defineAnatomy, type Anatomy, type AnatomyPart } from '@cocokits/shared';

/** Alert anatomy: a static message box with an icon, a title, a description and actions. */
export const alertAnatomy: Anatomy<
  'alert',
  {
    readonly root: AnatomyPart;
    readonly icon: AnatomyPart;
    readonly content: AnatomyPart;
    readonly title: AnatomyPart;
    readonly description: AnatomyPart;
    readonly actions: AnatomyPart;
  }
> = defineAnatomy({
  block: 'alert',
  parts: {
    root: { name: 'Root', description: 'The message box. It carries the live-region role.' },
    icon: { name: 'Icon', description: 'Holds the written icon before the text. Hidden from assistive technology.' },
    content: {
      name: 'Content',
      description: 'Wraps the title, the description and, when written inside it, the actions.',
    },
    title: { name: 'Title', description: 'The short line that says what happened.' },
    description: { name: 'Description', description: 'The longer text. It may hold a list or links.' },
    actions: { name: 'Actions', description: 'Holds the written buttons or links.' },
  },
});
