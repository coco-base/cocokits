// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, type ReactElement } from 'react';
import { heartIcon, minusIcon, plusIcon } from '@cocokits/icons';
import { IconProvider, ThemeProvider } from '@cocokits/react-core';
import { defineThemeConfig } from '@cocokits/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NumberField, type NumberFieldElement } from '../index';
import { drawnIconsIn } from '../../internal/tests/part-icon-fixtures';
import { decrease, Field, group, increase, spin } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('NumberField roles and attributes', () => {
  it('renders the group, the spinbutton and the value attributes', () => {
    render(<Field defaultValue={1234.5} min={0} max={5000} formatOptions={{ style: 'currency', currency: 'EUR' }} />);
    expect(group().className).toBe('cck-number-field');
    expect(spin().className).toBe('cck-number-field__input');
    expect(spin().getAttribute('type')).toBe('text');
    expect(spin().getAttribute('aria-valuenow')).toBe('1234.5');
    expect(spin().getAttribute('aria-valuemin')).toBe('0');
    expect(spin().getAttribute('aria-valuemax')).toBe('5000');
    expect(spin().getAttribute('aria-valuetext')).toBe('€1,234.50');
    expect(spin().getAttribute('autocomplete')).toBe('off');
    expect(spin().getAttribute('autocorrect')).toBe('off');
    expect(spin().getAttribute('spellcheck')).toBe('false');
    expect(spin().hasAttribute('name')).toBe(false);
  });

  it('has no valuenow and no valuetext for null', () => {
    render(<Field />);
    expect(spin().hasAttribute('aria-valuenow')).toBe(false);
    expect(spin().hasAttribute('aria-valuetext')).toBe(false);
  });

  it.each([
    ['no min', {}, 'text'],
    ['min -5', { min: -5 }, 'text'],
    ['min 0, no fraction digits', { min: 0, formatOptions: { maximumFractionDigits: 0 } }, 'numeric'],
    ['min 0, fraction digits', { min: 0 }, 'decimal'],
  ])('sets inputmode by the rule: %s', (_name, props, mode) => {
    render(<Field {...props} />);
    expect(spin().getAttribute('inputmode')).toBe(mode);
  });

  it('lets the author inputmode win', () => {
    render(<Field inputProps={{ inputMode: 'numeric' }} />);
    expect(spin().getAttribute('inputmode')).toBe('numeric');
  });

  it('passes placeholder, aria-label and the author description through', () => {
    render(<Field inputProps={{ placeholder: '0', 'aria-describedby': 'mine' }} />);
    expect(spin().getAttribute('placeholder')).toBe('0');
    expect(spin().getAttribute('aria-label')).toBe('Quantity');
    expect(spin().getAttribute('aria-describedby')).toBe('mine');
  });

  it('puts the ids of the root after the ids of the input in aria-describedby, and none on the root', () => {
    render(<Field aria-describedby="from-root" inputProps={{ 'aria-describedby': 'mine' }} />);
    expect(spin().getAttribute('aria-describedby')).toBe('mine from-root');
    expect(group().hasAttribute('aria-describedby')).toBe(false);
  });

  it('has invalid on the root before touch and aria-invalid only after blur', async () => {
    const user = userEvent.setup();
    render(<Field value={50} max={10} />);
    expect(group().hasAttribute('data-invalid')).toBe(true);
    expect(spin().hasAttribute('aria-invalid')).toBe(false);
    await user.click(spin());
    await user.tab();
    expect(spin().getAttribute('aria-invalid')).toBe('true');
  });

  it('sets aria-invalid after a submit attempt for the invalid input', async () => {
    const user = userEvent.setup();
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        <Field invalid />
        <button type="submit">Send</button>
      </form>,
    );
    expect(spin().hasAttribute('aria-invalid')).toBe(false);
    await user.click(screen.getByText('Send'));
    expect(spin().getAttribute('aria-invalid')).toBe('true');
    expect(group().hasAttribute('data-submitted')).toBe(true);
  });

  it('sets aria-required and the facts on the root', async () => {
    const user = userEvent.setup();
    render(<Field defaultValue={1} required pending />);
    expect(spin().getAttribute('aria-required')).toBe('true');
    expect(group().hasAttribute('data-required')).toBe(true);
    expect(group().hasAttribute('data-pending')).toBe(true);
    expect(group().hasAttribute('data-filled')).toBe(true);
    expect(group().hasAttribute('data-focused')).toBe(false);
    await user.click(spin());
    expect(group().hasAttribute('data-focused')).toBe(true);
    await user.keyboard('{ArrowUp}');
    expect(group().hasAttribute('data-dirty')).toBe(true);
    await user.tab();
    expect(group().hasAttribute('data-touched')).toBe(true);
  });

  it('disables the input and the buttons, and marks the root', () => {
    render(<Field disabled />);
    expect(spin().disabled).toBe(true);
    expect(increase().disabled).toBe(true);
    expect(decrease().disabled).toBe(true);
    expect(group().hasAttribute('data-disabled')).toBe(true);
  });

  it('makes the input read-only but focusable, and disables the buttons', () => {
    render(<Field readOnly />);
    expect(spin().readOnly).toBe(true);
    expect(increase().disabled).toBe(true);
    expect(group().hasAttribute('data-readonly')).toBe(true);
  });
});

describe('NumberField buttons', () => {
  it('renders button type, no tab stop, the label and the class', () => {
    render(<Field />);
    for (const button of [increase(), decrease()]) {
      expect(button.getAttribute('type')).toBe('button');
      expect(button.getAttribute('tabindex')).toBe('-1');
    }
    expect(increase().className).toBe('cck-number-field__increment');
    expect(decrease().className).toBe('cck-number-field__decrement');
  });

  it('draws the default plus and minus icons when empty', () => {
    render(
      <IconProvider icons={{ plus: plusIcon, minus: minusIcon }}>
        <Field />
      </IconProvider>,
    );
    expect(drawnIconsIn(increase())).toEqual(['plus']);
    expect(drawnIconsIn(decrease())).toEqual(['minus']);
  });

  it('draws the icon the theme names for a part, and the content of the author instead', () => {
    render(
      <ThemeProvider
        themeConfig={defineThemeConfig({
          name: 'test',
          components: { 'number-field': { icons: { increment: 'heart' } } },
        })}
      >
        <IconProvider icons={{ plus: plusIcon, minus: minusIcon, heart: heartIcon }}>
          <NumberField.Root>
            <NumberField.Input aria-label="Quantity" />
            <NumberField.Increment />
            <NumberField.Decrement>
              <span>Less</span>
            </NumberField.Decrement>
          </NumberField.Root>
        </IconProvider>
      </ThemeProvider>,
    );
    expect(drawnIconsIn(increase())).toEqual(['heart']);
    expect(drawnIconsIn(decrease())).toEqual([]);
  });

  it('disables a button at its limit with data-disabled, and both can step for null', () => {
    const { rerender } = render(<Field defaultValue={1} min={1} max={5} />);
    expect(decrease().disabled).toBe(true);
    expect(decrease().hasAttribute('data-disabled')).toBe(true);
    expect(increase().disabled).toBe(false);
    expect(increase().hasAttribute('data-disabled')).toBe(false);
    rerender(<Field value={5} min={1} max={5} />);
    expect(increase().disabled).toBe(true);
    rerender(<Field value={null} min={1} max={5} />);
    expect(increase().disabled).toBe(false);
    expect(decrease().disabled).toBe(false);
  });

  it('shows the content of the author instead of the icon and takes its own disabled', () => {
    render(
      <NumberField.Root defaultValue={3}>
        <NumberField.Input aria-label="Quantity" />
        <NumberField.Increment disabled>More</NumberField.Increment>
        <NumberField.Decrement>
          <span data-testid="own">Less</span>
        </NumberField.Decrement>
      </NumberField.Root>,
    );
    const more = screen.getByRole<HTMLButtonElement>('button', { name: 'Increase' });
    expect(more.textContent).toBe('More');
    expect(more.disabled).toBe(true);
    expect(more.hasAttribute('data-disabled')).toBe(true);
    expect(screen.getByTestId('own').closest('button')?.querySelector('svg')).toBeNull();
  });

  it('works with no buttons and with the buttons after the input', async () => {
    const user = userEvent.setup();
    render(
      <NumberField.Root defaultValue={1}>
        <NumberField.Input aria-label="Quantity" />
      </NumberField.Root>,
    );
    await user.click(spin());
    await user.keyboard('{ArrowUp}');
    expect(spin().value).toBe('2');
  });

  it('throws for a part outside the root', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<NumberField.Input aria-label="x" />)).toThrow(
      'CocoKits: <NumberField.Input> must be placed within <NumberField.Root>.',
    );
  });
});

describe('NumberField handle and element pass-through', () => {
  it('gives focus() and reset() on the root element', async () => {
    const user = userEvent.setup();
    const ref = createRef<NumberFieldElement>();
    const onValueChange = vi.fn();
    render(<Field ref={ref} defaultValue={2} onValueChange={onValueChange} />);
    ref.current?.focus();
    expect(document.activeElement).toBe(spin());
    await user.keyboard('{ArrowUp}');
    await user.tab();
    expect(group().hasAttribute('data-touched')).toBe(true);
    onValueChange.mockClear();
    ref.current?.reset();
    await screen.findByRole('group');
    expect(spin().value).toBe('3');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('renders a given element for the root, the input and a button, with the className and ref', () => {
    const rootRef = createRef<HTMLElement>();
    const ui: ReactElement = (
      <NumberField.Root render={<section data-x="1" />} className="mine" ref={rootRef as never}>
        <NumberField.Input aria-label="Quantity" className="mine-input" />
        <NumberField.Increment render={<a href="#more" />} />
      </NumberField.Root>
    );
    render(ui);
    expect(rootRef.current?.tagName).toBe('SECTION');
    expect(group().className).toBe('cck-number-field mine');
    expect(group().getAttribute('data-x')).toBe('1');
    expect(spin().className).toBe('cck-number-field__input mine-input');
    expect(screen.getByRole('link', { name: 'Increase' })).toBeDefined();
  });

  it('ignores an author role and data-invalid on the machine-owned parts', () => {
    render(
      <NumberField.Root role="presentation" data-invalid="x">
        <NumberField.Input aria-label="Quantity" aria-valuenow={99} />
      </NumberField.Root>,
    );
    expect(group().getAttribute('role')).toBe('group');
    expect(group().hasAttribute('data-invalid')).toBe(false);
    expect(spin().hasAttribute('aria-valuenow')).toBe(false);
  });
});
