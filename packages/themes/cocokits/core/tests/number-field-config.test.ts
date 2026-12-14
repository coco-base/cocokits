import { defineAnatomy, resolveThemeAttrs } from '@cocokits/shared';
import { describe, expect, it } from 'vitest';
import { numberFieldSizeDefaultMode, numberFieldSizeModes } from '../src/generated/token-modes';
import { cocokitsThemeConfig } from '../src/index';

const anatomy = defineAnatomy({
  block: 'number-field',
  parts: { root: { name: 'Root', description: 'The field.' } },
});

describe('cocokitsThemeConfig number-field', () => {
  const options = cocokitsThemeConfig.components['number-field'];

  it('has the size from the generated token modes, on the root', () => {
    expect(options.size).toMatchObject({ attrName: 'size', default: numberFieldSizeDefaultMode, partNames: ['root'] });
    expect(options.size.values).toBe(numberFieldSizeModes);
  });

  it('has the stepper layout on the root, split by default', () => {
    expect(options.stepperLayout).toMatchObject({
      attrName: 'stepper-layout',
      default: 'split',
      partNames: ['root'],
    });
    expect(options.stepperLayout.values).toEqual(['split', 'stacked']);
    expect(options.stepperLayout.description).toContain('stacked');
  });

  it('renders data-stepper-layout on the root only, split until an option is given', () => {
    expect(resolveThemeAttrs(cocokitsThemeConfig, anatomy).root).toEqual({
      'data-size': numberFieldSizeDefaultMode,
      'data-stepper-layout': 'split',
    });
    expect(resolveThemeAttrs(cocokitsThemeConfig, anatomy, { stepperLayout: 'stacked', size: 'lg' }).root).toEqual({
      'data-size': 'lg',
      'data-stepper-layout': 'stacked',
    });
    expect(resolveThemeAttrs(cocokitsThemeConfig, anatomy, { stepperLayout: null, size: null }).root).toEqual({});
  });
});
