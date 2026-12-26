// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FieldError } from '../../field-error';
import { FormField } from '../../form-field';
import { Hint } from '../../hint';
import { Label } from '../../label';
import { nextTask } from '../../internal/tests/choice-fixtures';
import { Slider } from '../index';
import type { SliderValue } from '../slider.types';
import { inputs, One, Pair, root } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const form = (): HTMLFormElement => {
  const element = document.querySelector('form');
  if (element === null) throw new Error('No form.');
  return element;
};
const entries = (name: string): string[] => new FormData(form()).getAll(name).map(String);

describe('Slider in a native form', () => {
  it('sends the value under the name: one entry for one thumb, two for a range, a thumb name winning', () => {
    render(
      <form>
        <One name="volume" defaultValue={40} />
        <Pair name="price" />
      </form>,
    );
    expect(entries('volume')).toEqual(['40']);
    expect(entries('price')).toEqual(['20', '80']);
  });

  it('lets a thumb name win over the root name', () => {
    render(
      <form>
        <Slider.Root name="price" defaultValue={[10, 90]} aria-label="Price">
          <Slider.Track>
            <Slider.Thumb index={0} />
            <Slider.Thumb index={1} name="max-price" />
          </Slider.Track>
        </Slider.Root>
      </form>,
    );
    expect(entries('price')).toEqual(['10']);
    expect(entries('max-price')).toEqual(['90']);
  });

  it('works for a slider outside its form with the `form` attribute', () => {
    render(
      <>
        <form id="f" />
        <One name="volume" form="f" defaultValue={30} />
      </>,
    );
    expect(entries('volume')).toEqual(['30']);
    expect(inputs()[0]?.form).toBe(form());
  });

  it('disables the inputs with a disabled fieldset', async () => {
    render(
      <form>
        <fieldset disabled>
          <One name="volume" />
        </fieldset>
      </form>,
    );
    await act(nextTask);
    expect(inputs()[0]?.disabled).toBe(true);
    expect(root().hasAttribute('data-disabled')).toBe(true);
    expect(entries('volume')).toEqual([]);
  });

  it('restores the value at mount on a reset, reports form-reset and clears touched, dirty and submitted', async () => {
    const onValueChange = vi.fn();
    render(
      <StrictMode>
        <form
          onSubmit={(event) => {
            event.preventDefault();
          }}
        >
          <Pair name="price" onValueChange={onValueChange} />
        </form>
      </StrictMode>,
    );
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    await user.tab();
    await user.tab();
    act(() => {
      form().requestSubmit();
    });
    expect(entries('price')).toEqual(['22', '80']);
    for (const name of ['touched', 'dirty', 'submitted']) expect(root().hasAttribute(`data-${name}`), name).toBe(true);
    onValueChange.mockClear();
    act(() => {
      form().reset();
    });
    await act(nextTask);
    expect(entries('price')).toEqual(['20', '80']);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith([20, 80], expect.objectContaining({ reason: 'form-reset' }));
    for (const name of ['touched', 'dirty', 'submitted']) expect(root().hasAttribute(`data-${name}`), name).toBe(false);
  });

  it('restores and reports the value shown at mount, not the raw off-grid value', async () => {
    const onValueChange = vi.fn();
    render(
      <form>
        <One name="volume" defaultValue={33} step={10} onValueChange={onValueChange} />
      </form>,
    );
    expect(inputs()[0]?.value).toBe('30');
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(inputs()[0]?.value).toBe('40');
    onValueChange.mockClear();
    act(() => {
      form().reset();
    });
    await act(nextTask);
    expect(onValueChange.mock.calls).toEqual([[30, expect.objectContaining({ reason: 'form-reset' })]]);
    expect(inputs()[0]?.value).toBe('30');
  });
});

function ParentRange({
  min,
  onValueChange,
}: {
  readonly min?: number;
  readonly onValueChange: (value: SliderValue) => void;
}): ReactElement {
  const [value, setValue] = useState<SliderValue>([20, 80]);
  return (
    <Pair
      name="price"
      min={min}
      value={value}
      onValueChange={(next) => {
        setValue(next);
        onValueChange(next);
      }}
    />
  );
}

type Range = (spy: (value: SliderValue) => void, min?: number) => ReactElement;

const ranges: readonly (readonly [string, Range])[] = [
  ['kept by the Slider', (spy, min) => <Pair name="price" min={min} onValueChange={spy} />],
  ['kept by the parent', (spy, min) => <ParentRange min={min} onValueChange={spy} />],
];

describe('a reset of a range that never moved', () => {
  it.each(ranges)('reports no change and clears touched: the value %s', async (_, range) => {
    const onValueChange = vi.fn();
    render(<form>{range(onValueChange)}</form>);
    const user = userEvent.setup();
    await user.tab();
    await user.tab();
    await user.tab();
    expect(root().hasAttribute('data-touched')).toBe(true);
    act(() => {
      form().reset();
    });
    await act(nextTask);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(entries('price')).toEqual(['20', '80']);
    expect(root().hasAttribute('data-touched')).toBe(false);
  });

  it.each(ranges)('reports no change after `min` moved the shown value: the value %s', async (_, range) => {
    const onValueChange = vi.fn();
    const { rerender } = render(<form>{range(onValueChange)}</form>);
    rerender(<form>{range(onValueChange, 30)}</form>);
    expect(entries('price')).toEqual(['30', '80']);
    act(() => {
      form().reset();
    });
    await act(nextTask);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(entries('price')).toEqual(['30', '80']);
  });
});

function Field({ range = false, error }: { readonly range?: boolean; readonly error?: boolean }): ReactElement {
  return (
    <FormField
      id="f"
      label={<Label>Price</Label>}
      hint={<Hint>Per night.</Hint>}
      error={error === true ? <FieldError>Too high.</FieldError> : undefined}
    >
      {range ? <Pair aria-label={undefined} invalid={error} /> : <One aria-label={undefined} invalid={error} />}
    </FormField>
  );
}

describe('Slider in a FormField', () => {
  it('one thumb: the input has the control id, the Label names it and the hint describes it', () => {
    render(<Field />);
    expect(inputs()[0]?.id).toBe('f-control');
    expect(document.querySelector('.cck-label')?.getAttribute('for')).toBe('f-control');
    expect(screen.getByRole('slider', { name: 'Price', description: 'Per night.' })).toBe(inputs()[0]);
  });

  it('a thumb `id` names the input, the Value and the Label', () => {
    render(
      <FormField id="f" label={<Label>Price</Label>}>
        <Slider.Root>
          <Slider.Track>
            <Slider.Thumb id="vol" />
          </Slider.Track>
          <Slider.Value />
        </Slider.Root>
      </FormField>,
    );
    expect(inputs()[0]?.id).toBe('vol');
    expect(document.querySelector('output')?.getAttribute('for')).toBe('vol');
    expect(document.querySelector('.cck-label')?.getAttribute('for')).toBe('vol');
  });

  it('a range is a group: the root is named by the Label and described by the hints, each thumb by its own label', () => {
    render(<Field range />);
    const group = screen.getByRole('group', { name: 'Price' });
    expect(group).toBe(root());
    expect(group.getAttribute('aria-describedby')).toBe('f-hint-1');
    expect(screen.getByRole('slider', { name: 'Minimum' })).toBe(inputs()[0]);
    expect(screen.getByRole('slider', { name: 'Maximum' })).toBe(inputs()[1]);
    expect(inputs()[0]?.hasAttribute('aria-describedby')).toBe(false);
  });

  it('shows invalid after the focus left, and sets touched only when it leaves the whole root', async () => {
    render(
      <>
        <Field range error />
        <button type="button">after</button>
      </>,
    );
    const user = userEvent.setup();
    await user.tab();
    await user.tab();
    expect(root().hasAttribute('data-touched')).toBe(false);
    expect(inputs()[0]?.hasAttribute('aria-invalid')).toBe(false);
    await user.tab();
    expect(root().hasAttribute('data-touched')).toBe(true);
    expect(inputs()[0]?.getAttribute('aria-invalid')).toBe('true');
    expect(screen.getByText('Too high.')).toBeTruthy();
  });

  it('focuses the first thumb through the handle of the root', () => {
    render(<Field range />);
    act(() => {
      root().focus();
    });
    expect(document.activeElement).toBe(inputs()[0]);
  });
});
