import { defineAnatomy, resolveThemeAttrs } from '@cocokits/shared';
import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  progressSizeDefaultMode,
  progressSizeModes,
  progressSpeedDefaultMode,
  progressSpeedModes,
} from '../src/generated/token-modes';
import { cocokitsThemeConfig } from '../src/index';

describe('cocokitsThemeConfig progress', () => {
  const { progress } = cocokitsThemeConfig.components;
  const part = (name: string) => ({ name, description: `The ${name}.` });
  const anatomy = defineAnatomy({
    block: 'progress',
    parts: {
      root: part('Root'),
      track: part('Track'),
      indicator: part('Indicator'),
      label: part('Label'),
      value: part('Value'),
    },
  });

  it('draws a bar or a circle on every part, a bar by default', () => {
    expect(progress.shape).toMatchObject({
      attrName: 'shape',
      values: ['bar', 'circle'],
      default: 'bar',
      partNames: ['root', 'track', 'indicator', 'label', 'value'],
    });
    expectTypeOf(progress.shape.values).toEqualTypeOf<readonly ['bar', 'circle']>();
  });

  it('takes the sizes xs to lg from the generated token modes, md by default', () => {
    expect(progress.size).toMatchObject({ attrName: 'size', default: 'md', partNames: ['root'] });
    expect(progress.size.values).toBe(progressSizeModes);
    expect(progress.size.values).toEqual(['xs', 'sm', 'md', 'lg']);
    expect(progress.size.default).toBe(progressSizeDefaultMode);
  });

  it('has the Active Color families without neutral, brand by default', () => {
    expect(progress.color).toMatchObject({ attrName: 'cck-color', default: 'brand', partNames: ['root'] });
    expect(progress.color.values).toEqual(['brand', 'info', 'success', 'warning', 'danger', 'contrast']);
  });

  it('has three kinds of movement on the indicator, loop by default', () => {
    expect(progress.animation).toMatchObject({
      attrName: 'animation',
      values: ['loop', 'elastic', 'pulse'],
      default: 'loop',
      partNames: ['indicator'],
    });
  });

  it('takes the speeds from the generated token modes, normal by default', () => {
    expect(progress.speed).toMatchObject({ attrName: 'speed', default: 'normal', partNames: ['root'] });
    expect(progress.speed.values).toBe(progressSpeedModes);
    expect(progress.speed.values).toEqual(['normal', 'slow', 'fast']);
    expect(progress.speed.default).toBe(progressSpeedDefaultMode);
  });

  it('describes every option', () => {
    for (const option of Object.values(progress)) expect(option.description.length).toBeGreaterThan(10);
  });

  it('resolves the defaults to data attributes on the parts that carry the option', () => {
    const attrs = resolveThemeAttrs(cocokitsThemeConfig, anatomy);
    expect(attrs.root).toEqual({
      'data-shape': 'bar',
      'data-size': 'md',
      'data-cck-color': 'brand',
      'data-speed': 'normal',
    });
    for (const name of ['track', 'label', 'value'] as const) expect(attrs[name]).toEqual({ 'data-shape': 'bar' });
    expect(attrs.indicator).toEqual({ 'data-shape': 'bar', 'data-animation': 'loop' });
  });

  it('lets an own option win and null remove', () => {
    const attrs = resolveThemeAttrs(cocokitsThemeConfig, anatomy, {
      shape: 'circle',
      size: 'xs',
      color: 'danger',
      animation: 'pulse',
      speed: null,
    });
    expect(attrs.root).toEqual({ 'data-shape': 'circle', 'data-size': 'xs', 'data-cck-color': 'danger' });
    expect(attrs.indicator).toEqual({ 'data-shape': 'circle', 'data-animation': 'pulse' });
    expect(attrs.value).toEqual({ 'data-shape': 'circle' });
  });
});
