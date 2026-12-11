import { describe, expect, it } from 'vitest';
import { CheckboxGroup } from '../../checkbox-group';
import { SelectRoot } from '../../select';
import { TabsRoot } from '../../tabs';
import { Toggle } from '../../toggle';
import { ToggleGroup } from '../../toggle-group';

/** R-VUE-1: a Root reports a change through `update:*` only. */
describe('Root emits', () => {
  it('SelectRoot reports changes through update:modelValue and update:open, and the leave through blur', () => {
    expect((SelectRoot as { emits?: readonly string[] }).emits).toEqual(['update:modelValue', 'update:open', 'blur']);
  });

  it('CheckboxGroup reports changes through update:modelValue and the leave through blur', () => {
    expect((CheckboxGroup as { emits?: readonly string[] }).emits).toEqual(['update:modelValue', 'blur']);
  });

  it('TabsRoot emits update:modelValue only', () => {
    expect((TabsRoot as { emits?: readonly string[] }).emits).toEqual(['update:modelValue']);
  });

  it('Toggle emits update:modelValue only, and ToggleGroup also the leave through blur', () => {
    expect((Toggle as { emits?: readonly string[] }).emits).toEqual(['update:modelValue']);
    expect((ToggleGroup as { emits?: readonly string[] }).emits).toEqual(['update:modelValue', 'blur']);
  });
});
