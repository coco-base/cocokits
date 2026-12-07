import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineAnatomy, resolveThemeAttrs } from '@cocokits/shared';
import { describe, expect, it } from 'vitest';
import { autocompleteInputSizeDefaultMode, autocompleteInputSizeModes } from '../src/generated/token-modes';
import { cocokitsThemeConfig, optionParents, resolveInheritedValue } from '../src/index';

const options = cocokitsThemeConfig.components.autocomplete;

/** The part names of the machine anatomy, read from its source (the theme package imports no machine). */
const partNames = [
  ...readFileSync(
    join(import.meta.dirname, '..', '..', '..', '..', 'machines', 'autocomplete', 'autocomplete.anatomy.ts'),
    'utf8',
  ).matchAll(/readonly (\w+): AnatomyPart/g),
].map((match) => match[1]);
const autocompleteAnatomy = defineAnatomy({
  block: 'autocomplete',
  parts: {
    root: { name: 'Root', description: 'Root.' },
    input: { name: 'Input', description: 'Input.' },
    clear: { name: 'Clear', description: 'Clear.' },
    content: { name: 'Content', description: 'Content.' },
    option: { name: 'Option', description: 'Option.' },
  },
});

describe('cocokitsThemeConfig autocomplete', () => {
  it('has the options size and indicator, and the icons', () => {
    expect(Object.keys(options)).toEqual(['size', 'indicator', 'icons']);
  });

  it('renders size as data-size on the input, default md, from the generated token modes', () => {
    expect(options.size.attrName).toBe('size');
    expect(options.size.partNames).toEqual(['input']);
    expect(options.size.values).toBe(autocompleteInputSizeModes);
    expect(options.size.values).toEqual(['sm', 'md', 'lg']);
    expect(options.size.default).toBe(autocompleteInputSizeDefaultMode);
    expect(options.size.default).toBe('md');
  });

  it('renders indicator as data-indicator on the content, absent until given', () => {
    expect(options.indicator.attrName).toBe('indicator');
    expect(options.indicator.partNames).toEqual(['content']);
    expect(options.indicator.values).toEqual(['checkmark', 'checkbox', 'none']);
    expect(options.indicator.default).toBeNull();
  });

  it('resolves the default, an own value and null on the right part only', () => {
    const resolved = resolveThemeAttrs(cocokitsThemeConfig, autocompleteAnatomy);
    expect(resolved.input).toEqual({ 'data-size': 'md' });
    expect(resolved.content).toEqual({});
    expect(resolved.root).toEqual({});
    expect(resolved.clear).toEqual({});
    expect(resolved.option).toEqual({});
    const own = resolveThemeAttrs(cocokitsThemeConfig, autocompleteAnatomy, { size: 'lg', indicator: 'checkbox' });
    expect(own.input).toEqual({ 'data-size': 'lg' });
    expect(own.content).toEqual({ 'data-indicator': 'checkbox' });
    const none = resolveThemeAttrs(cocokitsThemeConfig, autocompleteAnatomy, { size: null, indicator: null });
    expect(none.input).toEqual({});
    expect(none.content).toEqual({});
  });

  it('inherits size from the form field, nearest parent first', () => {
    expect(optionParents.autocomplete).toEqual({ size: ['form-field'] });
    expect(resolveInheritedValue(undefined, 'sm')).toBe('sm');
    expect(resolveInheritedValue('lg', 'sm')).toBe('lg');
  });

  it('names the clear icon of the theme and the check of the selected mark, both parts of the anatomy', () => {
    expect(options.icons).toEqual({ clear: 'circle-xmark', optionIndicator: 'check' });
    for (const part of Object.keys(options.icons)) expect(partNames).toContain(part);
  });
});
