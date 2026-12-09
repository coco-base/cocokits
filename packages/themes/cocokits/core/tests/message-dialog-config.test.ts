import { defineAnatomy, resolveThemeAttrs } from '@cocokits/shared';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { themeActiveColorDefaultMode, themeActiveColorModes } from '../src/generated/token-modes';
import { cocokitsThemeConfig } from '../src/index';

describe('cocokitsThemeConfig message-dialog', () => {
  const { tone } = cocokitsThemeConfig.components['message-dialog'];
  const anatomy = defineAnatomy({
    block: 'message-dialog',
    parts: {
      root: { name: 'Root', description: 'The root.' },
      icon: { name: 'Icon', description: 'The icon.' },
      field: { name: 'Field', description: 'The field.' },
      cancel: { name: 'Cancel', description: 'The cancel action.' },
      confirm: { name: 'Confirm', description: 'The confirm action.' },
    },
  });

  it('has one option, tone: the Active Color families on the icon and the confirm part, default brand', () => {
    expect(Object.keys(cocokitsThemeConfig.components['message-dialog'])).toEqual(['tone']);
    expect(tone.attrName).toBe('cck-color');
    expect(tone.values).toEqual(['brand', 'neutral', 'info', 'success', 'warning', 'danger', 'contrast']);
    expect(tone.values).toBe(themeActiveColorModes);
    expect(tone.default).toBe(themeActiveColorDefaultMode);
    expect(tone.default).toBe('brand');
    expect(tone.partNames).toEqual(['icon', 'confirm']);
    expectTypeOf(tone.partNames).toEqualTypeOf<readonly ['icon', 'confirm']>();
    expectTypeOf(tone.values[0]).toEqualTypeOf<'brand'>();
  });

  it('renders data-cck-color on the icon and the confirm part only, brand by default', () => {
    const resolved = resolveThemeAttrs(cocokitsThemeConfig, anatomy);
    expect(resolved.icon).toEqual({ 'data-cck-color': 'brand' });
    expect(resolved.confirm).toEqual({ 'data-cck-color': 'brand' });
    expect(resolved.root).toEqual({});
    expect(resolved.field).toEqual({});
    expect(resolved.cancel).toEqual({});
  });

  it('renders an own tone, and nothing for null', () => {
    const danger = resolveThemeAttrs(cocokitsThemeConfig, anatomy, { tone: 'danger' });
    expect(danger.icon).toEqual({ 'data-cck-color': 'danger' });
    expect(danger.confirm).toEqual({ 'data-cck-color': 'danger' });
    expect(danger.cancel).toEqual({});
    const none = resolveThemeAttrs(cocokitsThemeConfig, anatomy, { tone: null });
    expect(none.icon).toEqual({});
    expect(none.confirm).toEqual({});
  });
});
