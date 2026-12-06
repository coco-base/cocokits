import { defineAnatomy, resolveThemeAttrs } from '@cocokits/shared';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { cocokitsThemeConfig } from '../src/index';

describe('cocokitsThemeConfig skeleton', () => {
  const { skeleton } = cocokitsThemeConfig.components;
  const anatomy = defineAnatomy({
    block: 'skeleton',
    parts: { root: { name: 'Root', description: 'The placeholder.' } },
  });

  it('has the shapes text, rectangle and circle on the root, text by default', () => {
    expect(skeleton.shape).toMatchObject({
      attrName: 'shape',
      values: ['text', 'rectangle', 'circle'],
      default: 'text',
      partNames: ['root'],
    });
    expectTypeOf(skeleton.shape.values).toEqualTypeOf<readonly ['text', 'rectangle', 'circle']>();
  });

  it('has the animations pulse, wave and none on the root, pulse by default', () => {
    expect(skeleton.animation).toMatchObject({
      attrName: 'animation',
      values: ['pulse', 'wave', 'none'],
      default: 'pulse',
      partNames: ['root'],
    });
    expectTypeOf(skeleton.animation.values).toEqualTypeOf<readonly ['pulse', 'wave', 'none']>();
  });

  it('describes both options', () => {
    expect(skeleton.shape.description).toBe('The outline of the placeholder: a line of text, a block or a circle.');
    expect(skeleton.animation.description).toBe(
      'How the placeholder moves while it waits: it fades, a light band crosses it, or it stays still.',
    );
  });

  it('resolves the defaults to data attributes on the root', () => {
    expect(resolveThemeAttrs(cocokitsThemeConfig, anatomy).root).toEqual({
      'data-shape': 'text',
      'data-animation': 'pulse',
    });
  });

  it('lets an own option win and null remove', () => {
    expect(resolveThemeAttrs(cocokitsThemeConfig, anatomy, { shape: 'circle', animation: null }).root).toEqual({
      'data-shape': 'circle',
    });
  });
});
