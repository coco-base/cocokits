import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { REPO } from '../api-docs-common/testing/scratch';
import { extractReactApiDocs } from './extract';

const PROJECT = join(REPO, 'packages', 'react');

describe('extractReactApiDocs, the Slider marks', () => {
  it('lists the default slot of Slider.Marks and Slider.Mark, as the other frameworks do', () => {
    const slider = extractReactApiDocs(REPO, PROJECT, join(PROJECT, 'tsconfig.lib.json')).find(
      (doc) => doc.component === 'slider',
    );
    const slotsOf = (name: string): readonly string[] =>
      (slider?.parts.find((part) => part.name === name)?.slots ?? []).map((slot) => slot.name);
    expect(slotsOf('SliderMarks')).toEqual(['default']);
    expect(slotsOf('SliderMark')).toEqual(['default']);
  }, 120_000);
});
