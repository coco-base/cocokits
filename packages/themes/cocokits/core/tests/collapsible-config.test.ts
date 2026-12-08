import { defineAnatomy, resolveThemeAttrs } from '@cocokits/shared';
import { describe, expect, it } from 'vitest';
import { cocokitsThemeConfig } from '../src/index';

describe('cocokitsThemeConfig collapsible', () => {
  const options = cocokitsThemeConfig.components.collapsible;
  const anatomy = defineAnatomy({
    block: 'collapsible',
    parts: {
      root: { name: 'Root', description: 'The root.' },
      trigger: { name: 'Trigger', description: 'The trigger.' },
      indicator: { name: 'Indicator', description: 'The indicator.' },
      content: { name: 'Content', description: 'The content.' },
    },
  });

  it('has one option, togglePosition, and the indicator icon; no size, variant or hideToggle', () => {
    expect(Object.keys(options)).toEqual(['togglePosition', 'icons']);
  });

  it('renders data-toggle-position on the root only, after or before, default after', () => {
    expect(options.togglePosition.attrName).toBe('toggle-position');
    expect(options.togglePosition.values).toEqual(['after', 'before']);
    expect(options.togglePosition.default).toBe('after');
    expect(options.togglePosition.partNames).toEqual(['root']);
  });

  it('names the chevron-down icon for the indicator', () => {
    expect(options.icons).toEqual({ indicator: 'chevron-down' });
  });

  it('resolves the default, an own value and null, on the root and on no other part', () => {
    const resolved = resolveThemeAttrs(cocokitsThemeConfig, anatomy);
    expect(resolved.root).toEqual({ 'data-toggle-position': 'after' });
    for (const part of ['trigger', 'indicator', 'content'] as const) expect(resolved[part]).toEqual({});
    expect(resolveThemeAttrs(cocokitsThemeConfig, anatomy, { togglePosition: 'before' }).root).toEqual({
      'data-toggle-position': 'before',
    });
    expect(resolveThemeAttrs(cocokitsThemeConfig, anatomy, { togglePosition: null }).root).toEqual({});
  });

  it('renders no attribute for the icon option', () => {
    const resolved = resolveThemeAttrs(cocokitsThemeConfig, anatomy);
    expect(Object.values(resolved.root)).not.toContain('chevron-down');
    expect(resolved.indicator).toEqual({});
  });
});
