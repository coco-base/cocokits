// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ConfigProvider } from '@cocokits/react-core';
import { NumberField, NumberFieldConfigProvider } from '../index';
import { decrease, increase, spin } from './fixtures';

afterEach(cleanup);

describe('NumberField config', () => {
  it('names the buttons in English by default', () => {
    render(<Fields />);
    expect(increase().getAttribute('aria-label')).toBe('Increase');
    expect(decrease().getAttribute('aria-label')).toBe('Decrease');
  });

  it('takes the labels from the labels prop, then the provider, then the app-wide config, merged per key', () => {
    render(
      <ConfigProvider numberField={{ labels: { increment: 'App plus', decrement: 'App minus' } }}>
        <NumberFieldConfigProvider labels={{ decrement: 'Provider minus' }}>
          <Fields labels={{ increment: 'Own plus' }} />
        </NumberFieldConfigProvider>
      </ConfigProvider>,
    );
    expect(document.querySelector('.cck-number-field__increment')?.getAttribute('aria-label')).toBe('Own plus');
    expect(document.querySelector('.cck-number-field__decrement')?.getAttribute('aria-label')).toBe('Provider minus');
  });

  it('merges nested providers key by key', () => {
    render(
      <NumberFieldConfigProvider labels={{ increment: 'Outer plus', decrement: 'Outer minus' }}>
        <NumberFieldConfigProvider labels={{ decrement: 'Inner minus' }}>
          <Fields />
        </NumberFieldConfigProvider>
      </NumberFieldConfigProvider>,
    );
    expect(document.querySelector('.cck-number-field__increment')?.getAttribute('aria-label')).toBe('Outer plus');
    expect(document.querySelector('.cck-number-field__decrement')?.getAttribute('aria-label')).toBe('Inner minus');
  });

  it('shows the number in the locale prop, then the app-wide locale, then en-US', () => {
    const { unmount } = render(
      <ConfigProvider locale="de-DE">
        <Fields defaultValue={1234.5} locale="en-US" />
      </ConfigProvider>,
    );
    expect(spin().value).toBe('1,234.5');
    unmount();
    const app = render(
      <ConfigProvider locale="de-DE">
        <Fields defaultValue={1234.5} />
      </ConfigProvider>,
    );
    expect(spin().value).toBe('1.234,5');
    app.unmount();
    render(<Fields defaultValue={1234.5} />);
    expect(spin().value).toBe('1,234.5');
  });
});

function Fields(props: Record<string, unknown>): React.ReactElement {
  return (
    <NumberField.Root {...props}>
      <NumberField.Decrement />
      <NumberField.Input aria-label="Quantity" />
      <NumberField.Increment />
    </NumberField.Root>
  );
}
