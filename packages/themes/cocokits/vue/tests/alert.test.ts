// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/vue';
import { h, ref } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { AlertRoot as BaseAlertRoot } from '@cocokits/vue/alert';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { AlertContent, AlertDescription, AlertIcon, AlertRoot, AlertTitle, type AlertRootProps } from '../src/index';
import { themed } from './helpers';

afterEach(cleanup);

const { variant, color, size } = cocokitsThemeConfig.components.alert;

function mountAlert(props: Partial<AlertRootProps> = {}): HTMLElement {
  render(themed(() => h(AlertRoot, { 'data-testid': 'alert', ...props }, () => 'Saved')));
  return screen.getByTestId('alert');
}

describe('theme AlertRoot', () => {
  it('renders the config defaults, the class, the role and the text', () => {
    const el = mountAlert();
    expect(el.tagName).toBe('DIV');
    expect(el.getAttribute('data-variant')).toBe('soft');
    expect(el.getAttribute('data-cck-color')).toBe('neutral');
    expect(el.getAttribute('data-size')).toBe('md');
    expect(el.classList.contains('cck-alert')).toBe(true);
    expect(el.getAttribute('role')).toBe('alert');
    expect(el.textContent).toBe('Saved');
  });

  it.each(variant.values)('moves data-variant to %s', (value) => {
    expect(mountAlert({ variant: value }).getAttribute('data-variant')).toBe(value);
  });

  it.each(color.values)('moves data-cck-color to %s', (value) => {
    expect(mountAlert({ color: value }).getAttribute('data-cck-color')).toBe(value);
  });

  it.each(size.values)('moves data-size to %s', (value) => {
    expect(mountAlert({ size: value }).getAttribute('data-size')).toBe(value);
  });

  it('removes an attribute with null', () => {
    const el = mountAlert({ variant: null });
    expect(el.hasAttribute('data-variant')).toBe(false);
    expect(el.getAttribute('data-size')).toBe('md');
  });

  it('lets a provider override win over the default and the own prop over the override', () => {
    render(
      themed(() => h(AlertRoot, { 'data-testid': 'alert', size: 'sm' }), {
        alert: { variant: 'outline', size: 'lg' },
      }),
    );
    const el = screen.getByTestId('alert');
    expect(el.getAttribute('data-variant')).toBe('outline');
    expect(el.getAttribute('data-size')).toBe('sm');
  });

  it('exposes the rendered root element through a component ref', () => {
    const root = ref<{ readonly element: Element | null } | null>(null);
    render(themed(() => h(AlertRoot, { 'data-testid': 'alert', ref: root })));
    expect(root.value?.element).toBe(screen.getByTestId('alert'));
  });

  it('keeps the base role prop and renders no theme option as an attribute', () => {
    const el = mountAlert({ role: 'none', size: 'lg' });
    expect(el.hasAttribute('role')).toBe(false);
    expect(el.hasAttribute('size')).toBe(false);
  });

  it('re-exports the base parts with their classes', () => {
    expect(AlertRoot).not.toBe(BaseAlertRoot);
    render(
      themed(() =>
        h(AlertRoot, null, () => [
          h(AlertIcon, { 'data-testid': 'icon' }),
          h(AlertContent, null, () => [
            h(AlertTitle, { 'data-testid': 'title' }, () => 'T'),
            h(AlertDescription, { 'data-testid': 'description' }, () => 'D'),
          ]),
        ]),
      ),
    );
    expect(screen.getByTestId('icon').classList.contains('cck-alert__icon')).toBe(true);
    expect(screen.getByTestId('title').classList.contains('cck-alert__title')).toBe(true);
    expect(screen.getByTestId('description').classList.contains('cck-alert__description')).toBe(true);
  });
});
