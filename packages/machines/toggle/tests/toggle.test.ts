import { describe, expect, it } from 'vitest';
import type { ToggleGroupToggleFacts } from '../../toggle-group';
import { getToggleProps, toggleAnatomy, toggleMeta, type ToggleProps, type ToggleRootProps } from '../index';

const dataKeys = (root: ToggleRootProps): string[] =>
  Object.entries(root)
    .filter(([name, value]) => name.startsWith('data-') && value !== undefined)
    .map(([name]) => name)
    .sort();

describe('getToggleProps', () => {
  it('renders the class, an explicit aria-pressed false and no data attribute at rest', () => {
    const root = getToggleProps({ element: 'button' });
    expect(toggleAnatomy.classes.root).toBe('cck-toggle');
    expect(root).toMatchObject({ class: 'cck-toggle', 'aria-pressed': 'false' });
    expect(root.role).toBeUndefined();
    expect(root.disabled).toBeUndefined();
    expect(dataKeys(root)).toEqual([]);
  });

  it('renders aria-pressed true and data-pressed while pressed', () => {
    const root = getToggleProps({ element: 'button', pressed: true });
    expect(root).toMatchObject({ 'aria-pressed': 'true', 'data-pressed': '' });
  });

  it.each([
    ['a native button', 'button', { disabled: true, 'data-disabled': '' }, ['aria-disabled', 'tabIndex']],
    ['another element', 'other', { 'aria-disabled': 'true', tabIndex: -1, 'data-disabled': '' }, ['disabled']],
  ] as const)('marks a disabled %s', (_name, element, present, absent) => {
    const root = getToggleProps({ element, disabled: true });
    expect(root).toMatchObject(present);
    for (const key of absent) expect(root[key as keyof ToggleRootProps]).toBeUndefined();
  });

  it('renders exactly the data attributes of the meta while everything holds', () => {
    expect(dataKeys(getToggleProps({ element: 'button', pressed: true, disabled: true }))).toEqual(
      [...toggleMeta.dataAttrs.root].sort(),
    );
  });

  it.each<[string, ToggleGroupToggleFacts, Partial<ToggleRootProps>]>([
    [
      'single, pressed',
      { pressed: true, role: 'radio', tabIndex: 0 },
      { role: 'radio', 'aria-checked': 'true', tabIndex: 0, 'data-pressed': '' },
    ],
    [
      'single, unpressed',
      { pressed: false, role: 'radio', tabIndex: -1 },
      { role: 'radio', 'aria-checked': 'false', tabIndex: -1 },
    ],
    [
      'multiple, pressed',
      { pressed: true, tabIndex: -1 },
      { 'aria-pressed': 'true', tabIndex: -1, 'data-pressed': '' },
    ],
    ['before mount', { pressed: false }, { 'aria-pressed': 'false' }],
  ])('takes the state of the group: %s', (_name, group, expected) => {
    const root = getToggleProps({ element: 'button', group });
    expect(root).toMatchObject(expected);
    if (group.role === 'radio') expect(root['aria-pressed']).toBeUndefined();
    else {
      expect(root['aria-checked']).toBeUndefined();
      expect(root.role).toBeUndefined();
    }
  });

  it('ignores its own pressed state inside a group', () => {
    const props: ToggleProps = { element: 'button', pressed: true, group: { pressed: false } };
    expect(getToggleProps(props)).toMatchObject({ 'aria-pressed': 'false' });
    expect(getToggleProps(props)['data-pressed']).toBeUndefined();
  });

  it('disables a Toggle the group disables, whatever its own state', () => {
    const root = getToggleProps({ element: 'button', group: { pressed: false, disabled: true } });
    expect(root).toMatchObject({ disabled: true, 'data-disabled': '' });
  });

  it('keeps the tab stop of the group on a disabled other element', () => {
    const root = getToggleProps({ element: 'other', disabled: true, group: { pressed: false, tabIndex: -1 } });
    expect(root.tabIndex).toBe(-1);
  });

  it('declares its role, link and default element in the meta', () => {
    expect(toggleMeta.roles.root).toBeNull();
    expect(toggleMeta.apg).toBe('https://www.w3.org/WAI/ARIA/apg/patterns/button/');
    expect(toggleMeta.defaultElements?.root).toBe('button');
    expect(toggleMeta.keyboard.map((row) => row.key)).toEqual(expect.arrayContaining(['Space', 'Enter']));
  });
  it.each(['Enter', 'Space'])('says in words what %s does inside a group', (key) => {
    const row = toggleMeta.keyboard.find((entry) => entry.key === key);
    expect(row?.action).not.toMatch(/press table/i);
    expect(row?.action).toContain('a press on the pressed Toggle releases it');
    expect(row?.action).toContain('`disallowEmpty` keeps the last pressed Toggle pressed');
  });
});
