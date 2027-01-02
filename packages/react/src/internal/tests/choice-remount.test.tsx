// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Checkbox } from '../../checkbox';
import { CheckboxGroup } from '../../checkbox-group';
import { Radio } from '../../radio';
import { RadioGroup } from '../../radio-group';
import { Switch } from '../../switch';
import { isSet, must, nextTask, strict } from './choice-fixtures';

afterEach(() => {
  cleanup();
});

const onChange = vi.fn();
afterEach(() => {
  onChange.mockClear();
});

/** Another tag for the root, so React makes a new input. */
const asSection = <section />;
const input = (name: string): HTMLInputElement => screen.getByLabelText<HTMLInputElement>(name);
/** What the input holds and what the root shows. */
const shown = (name: string): readonly boolean[] => [
  input(name).checked,
  isSet(must(input(name).closest('.cck-checkbox, .cck-switch, .cck-radio')), 'data-checked'),
];
const both = (checked: boolean): readonly boolean[] => [checked, checked];

/** Renders the next view and checks that it has a new input for the name. */
function remount(rerender: (ui: ReactElement) => void, ui: ReactElement, name: string): void {
  const before = input(name);
  onChange.mockClear();
  rerender(strict(ui));
  expect(input(name)).not.toBe(before);
}

const controls = [
  ['Checkbox', Checkbox],
  ['Switch', Switch],
  ['Radio', Radio],
] as const;

describe.each(controls)('a new native input of a %s', (_name, Control) => {
  const view = (props: object, isSection = false): ReactElement => (
    <Control {...props} onCheckedChange={onChange} {...(isSection ? { render: asSection } : {})}>
      A
    </Control>
  );

  it.each([true, false])('holds the value the parent passed since the mount: %s', (checked) => {
    const { rerender } = render(strict(view({ checked: !checked })));
    rerender(strict(view({ checked })));
    expect(shown('A')).toEqual(both(checked));
    remount(rerender, view({ checked }, true), 'A');
    expect(shown('A')).toEqual(both(checked));
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each([true, false])('holds the value that comes with it: %s', (checked) => {
    const { rerender } = render(strict(view({ checked: !checked })));
    remount(rerender, view({ checked }, true), 'A');
    expect(shown('A')).toEqual(both(checked));
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each([{}, { checked: false }])('holds what the user checked, with the props %o', (props) => {
    const { rerender } = render(strict(view(props)));
    input('A').click();
    expect(onChange).toHaveBeenCalledOnce();
    remount(rerender, view(props, true), 'A');
    expect(shown('A')).toEqual(both(true));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('holds what was written into the element, and a form reset still gives the start state', () => {
    const { rerender } = render(strict(view({ defaultChecked: true })));
    input('A').checked = false;
    remount(rerender, view({ defaultChecked: true }, true), 'A');
    expect(shown('A')).toEqual(both(false));
    expect(input('A').defaultChecked).toBe(true);
  });
});

describe.each(controls)('the form of a new native input of a %s', (_name, Control) => {
  const view = (props: object, isSection = false, isDisabled = false): ReactElement => (
    <form>
      <fieldset disabled={isDisabled}>
        <Control {...props} onCheckedChange={onChange} {...(isSection ? { render: asSection } : {})}>
          A
        </Control>
      </fieldset>
    </form>
  );
  const isDisabled = (): boolean =>
    isSet(must(input('A').closest('.cck-checkbox, .cck-switch, .cck-radio')), 'data-disabled');

  it.each([{}, { checked: false }])('resets it and reports the reset once, with the props %o', async (props) => {
    const { rerender } = render(strict(view(props)));
    act(() => {
      input('A').click();
    });
    remount(rerender, view(props, true), 'A');
    await act(async () => {
      must(input('A').form).reset();
      await nextTask();
    });
    expect(shown('A')).toEqual(both(false));
    expect(onChange.mock.calls).toEqual([[false, expect.objectContaining({ reason: 'form-reset' })]]);
  });

  it.each([{}, { checked: false }])('disables and enables it by a fieldset, with the props %o', async (props) => {
    const { rerender } = render(strict(view(props)));
    remount(rerender, view(props, true), 'A');
    for (const disabled of [true, false]) {
      await act(async () => {
        rerender(strict(view(props, true, disabled)));
        await nextTask();
      });
      expect(isDisabled()).toBe(disabled);
    }
  });
});

describe('a new native input in a group', () => {
  it.each([{}, { checked: false }])(
    'reports that the user checked another native radio, with the props %o',
    (props) => {
      const view = (isSection = false): ReactElement => (
        <form>
          <Radio {...props} name="plan" onCheckedChange={onChange} {...(isSection ? { render: asSection } : {})}>
            A
          </Radio>
          <input type="radio" name="plan" aria-label="Native" />
        </form>
      );
      const { rerender } = render(strict(view()));
      act(() => {
        input('A').click();
      });
      remount(rerender, view(true), 'A');
      act(() => {
        input('Native').click();
      });
      expect(shown('A')).toEqual(both(false));
      expect(onChange.mock.calls).toEqual([[false, expect.objectContaining({ reason: 'user' })]]);
    },
  );

  it('holds the value of the CheckboxGroup', () => {
    const view = (value: string[], isSection = false): ReactElement => (
      <CheckboxGroup aria-label="Group" value={value} onValueChange={onChange}>
        <Checkbox value="a" {...(isSection ? { render: asSection } : {})}>
          A
        </Checkbox>
        <Checkbox value="b">B</Checkbox>
      </CheckboxGroup>
    );
    const { rerender } = render(strict(view(['b'])));
    rerender(strict(view(['a'])));
    remount(rerender, view(['a'], true), 'A');
    expect([shown('A'), shown('B')]).toEqual([both(true), both(false)]);
    expect(onChange).not.toHaveBeenCalled();
  });

  // A radio that starts checked takes the check of the others when it comes into the page.
  const sections = [[['A']], [['B']], [['A', 'B']]];
  const item = (name: string, props: object, inSection: readonly string[]): ReactElement => (
    <Radio key={name} {...props} {...(inSection.includes(name) ? { render: asSection } : {})}>
      {name}
    </Radio>
  );

  describe.each([
    ['A', 'B'],
    ['B', 'A'],
  ])('with the radios in the order %s, %s', (...order) => {
    it.each(sections)('holds the value of the RadioGroup, new: %j', (inSection) => {
      const view = (value: string, renewed: readonly string[] = []): ReactElement => (
        <RadioGroup aria-label="Group" value={value} onValueChange={onChange}>
          {order.map((name) => item(name, { value: name }, renewed))}
        </RadioGroup>
      );
      const { rerender } = render(strict(view('A')));
      rerender(strict(view('B')));
      remount(rerender, view('B', inSection), inSection[0]);
      expect([shown('A'), shown('B')]).toEqual([both(false), both(true)]);
      expect(onChange).not.toHaveBeenCalled();
    });

    it.each(sections)('holds the values that come with it, new: %j', (inSection) => {
      const view = (value: string, renewed: readonly string[] = []): ReactElement => (
        <form>{order.map((name) => item(name, { name: 'plan', checked: name === value }, renewed))}</form>
      );
      const { rerender } = render(strict(view('A')));
      remount(rerender, view('B', inSection), inSection[0]);
      expect([shown('A'), shown('B')]).toEqual([both(false), both(true)]);
      remount(rerender, view('A'), inSection[0]);
      expect([shown('A'), shown('B')]).toEqual([both(true), both(false)]);
    });

    it.each(sections)('holds the choice of the user among unbound radios, new: %j', (inSection) => {
      const view = (renewed: readonly string[] = []): ReactElement => (
        <form>
          {order.map((name) =>
            item(name, { name: 'plan', defaultChecked: name === 'A', onCheckedChange: onChange }, renewed),
          )}
        </form>
      );
      const { rerender } = render(strict(view()));
      input('B').click();
      remount(rerender, view(inSection), inSection[0]);
      expect([shown('A'), shown('B')]).toEqual([both(false), both(true)]);
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  it('leaves a radio without a name alone', () => {
    const view = (isSection = false): ReactElement => (
      <>
        {item('A', { defaultChecked: true }, isSection ? ['A'] : [])}
        {item('B', { defaultChecked: true }, [])}
      </>
    );
    const { rerender } = render(strict(view()));
    input('A').checked = false;
    input('B').checked = false;
    remount(rerender, view(true), 'A');
    expect([shown('A'), shown('B')]).toEqual([both(false), both(false)]);
  });

  it('leaves the radios of another group alone', () => {
    const view = (isSection = false): ReactElement => (
      <>
        {item('A', { name: 'plan', defaultChecked: true }, isSection ? ['A'] : [])}
        {item('B', { name: 'plan' }, [])}
        {item('C', { name: 'team', defaultChecked: true }, [])}
      </>
    );
    const { rerender } = render(strict(view()));
    input('B').click();
    input('C').checked = false;
    remount(rerender, view(true), 'A');
    expect([shown('A'), shown('B'), shown('C')]).toEqual([both(false), both(true), both(false)]);
  });
});
