import { defineAnatomy, type Anatomy, type AnatomyPart } from '@cocokits/shared';

/** Slider anatomy: a root around a track that holds the filled range and one thumb (with its native range input) per value. */
export const sliderAnatomy: Anatomy<
  'slider',
  {
    readonly root: AnatomyPart;
    readonly track: AnatomyPart;
    readonly range: AnatomyPart;
    readonly thumb: AnatomyPart;
    readonly input: AnatomyPart;
    readonly value: AnatomyPart;
  }
> = defineAnatomy({
  block: 'slider',
  parts: {
    root: {
      name: 'Root',
      description: 'The root. It renders the facts as `data-*`; it has the `group` role only with two thumbs.',
    },
    track: {
      name: 'Track',
      description: 'The pointer target. The positions of the range and the thumbs are measured against it.',
    },
    range: {
      name: 'Range',
      description: 'The filled part of the track: from its start to the thumb, or between two thumbs.',
    },
    thumb: { name: 'Thumb', description: 'The visible handle. It holds its native input.' },
    input: {
      name: 'Input',
      description: 'The native `input type="range"`: the slider role, the focus target and the form value.',
    },
    value: { name: 'Value', description: 'Optional native `output` with the text of the value or values.' },
  },
});
