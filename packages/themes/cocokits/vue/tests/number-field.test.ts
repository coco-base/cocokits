// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/vue';
import { h, nextTick, ref, type VNode } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { NumberFieldDecrement, NumberFieldIncrement, NumberFieldInput, NumberFieldRoot } from '../src/index';
import { themed } from './helpers';

afterEach(cleanup);

const options = cocokitsThemeConfig.components['number-field'];

const root = (container: Element): Element => {
  const element = container.querySelector('.cck-number-field');
  if (!element) throw new Error('no .cck-number-field');
  return element;
};

const ui = (props: Record<string, unknown> = {}): VNode =>
  h(NumberFieldRoot, props as never, () => [
    h(NumberFieldDecrement),
    h(NumberFieldInput, { 'aria-label': 'Quantity' }),
    h(NumberFieldIncrement),
  ]);

describe('theme number-field stepperLayout', () => {
  it('renders the config default on the root', () => {
    const { container } = render(themed(() => ui()));
    expect(root(container).getAttribute('data-stepper-layout')).toBe('split');
    expect(root(container).getAttribute('data-size')).toBe('md');
  });

  it.each(options.stepperLayout.values)('moves data-stepper-layout to %s', (value) => {
    const { container } = render(themed(() => ui({ stepperLayout: value })));
    expect(root(container).getAttribute('data-stepper-layout')).toBe(value);
  });

  it('renders the option on the root only', () => {
    const { container } = render(themed(() => ui({ stepperLayout: 'stacked' })));
    expect(container.querySelectorAll('[data-stepper-layout]')).toHaveLength(1);
  });

  it('removes the attribute with null', () => {
    const { container } = render(themed(() => ui({ stepperLayout: null })));
    expect(root(container).hasAttribute('data-stepper-layout')).toBe(false);
  });

  it('lets a provider override win over the default, and the own prop over the override', () => {
    const overridden = render(themed(() => ui(), { 'number-field': { stepperLayout: 'stacked' } }));
    expect(root(overridden.container).getAttribute('data-stepper-layout')).toBe('stacked');
    cleanup();
    const own = render(themed(() => ui({ stepperLayout: 'split' }), { 'number-field': { stepperLayout: 'stacked' } }));
    expect(root(own.container).getAttribute('data-stepper-layout')).toBe('split');
  });

  it('follows a changed option', async () => {
    const current = ref<'split' | 'stacked'>('split');
    const { container } = render(themed(() => ui({ stepperLayout: current.value })));
    expect(root(container).getAttribute('data-stepper-layout')).toBe('split');
    current.value = 'stacked';
    await nextTick();
    expect(root(container).getAttribute('data-stepper-layout')).toBe('stacked');
  });

  it('keeps data-size beside it', () => {
    const { container } = render(themed(() => ui({ size: 'lg', stepperLayout: 'stacked' })));
    expect(root(container).getAttribute('data-size')).toBe('lg');
  });
});

describe('theme number-field aria-describedby', () => {
  it('puts the id given on the themed root into the aria-describedby of the input', () => {
    const { container } = render(themed(() => ui({ 'aria-describedby': 'quantity-help' })));
    expect(container.querySelector('input.cck-number-field__input')?.getAttribute('aria-describedby')).toContain(
      'quantity-help',
    );
  });
});
