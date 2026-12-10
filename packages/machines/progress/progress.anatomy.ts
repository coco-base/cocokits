import { defineAnatomy, type Anatomy, type AnatomyPart } from '@cocokits/shared';

/** Progress anatomy: the root, the track with its indicator, a label and the value text. */
export const progressAnatomy: Anatomy<
  'progress',
  {
    readonly root: AnatomyPart;
    readonly track: AnatomyPart;
    readonly indicator: AnatomyPart;
    readonly label: AnatomyPart;
    readonly value: AnatomyPart;
  }
> = defineAnatomy({
  block: 'progress',
  parts: {
    root: {
      name: 'Root',
      description: 'The progress bar. It has the `progressbar` role and writes `--progress-percent`.',
    },
    track: { name: 'Track', description: 'The full length of the task. It holds the indicator.' },
    indicator: { name: 'Indicator', description: 'The part of the task that is done. It sits inside the track.' },
    label: { name: 'Label', description: 'The text that names the progress. It is optional.' },
    value: {
      name: 'Value',
      description: 'The value text, or your own content. It is hidden from assistive technology. It is optional.',
    },
  },
});
