// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { ThemeProvider } from '@cocokits/react-core';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import {
  Accordion,
  Avatar,
  AvatarGroup,
  AvatarLabel,
  Badge,
  Button,
  FormField,
  IconButton,
  Slider,
  Progress,
  Switch,
  Textarea,
} from '../src/index';
import { themed } from './helpers';

afterEach(cleanup);

const { components } = cocokitsThemeConfig;
/** The root of a component: a native attribute such as `data-testid` may land on its input, so look outwards. */
const attr = (id: string, name: string): string | null => {
  const element = screen.getByTestId(id);
  return (element.closest(`.cck-${id}`) ?? element).getAttribute(name);
};

/** The element of one component with the option `props`; the table below picks the option under test. */
const make = (id: string, props: Record<string, unknown>): ReactElement => {
  const all = { 'data-testid': id, ...props };
  switch (id) {
    case 'button':
      return <Button {...all}>Save</Button>;
    case 'icon-button':
      return <IconButton aria-label="Add" {...all} />;
    case 'avatar':
      return <Avatar.Root {...all} />;
    case 'avatar-group':
      return <AvatarGroup {...all} />;
    case 'avatar-label':
      return <AvatarLabel name="Ada" {...all} />;
    case 'accordion':
      return (
        <Accordion.Root type="single" {...all}>
          <Accordion.Item value="shipping">
            <Accordion.Header>
              <Accordion.Trigger>Shipping</Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content>Orders leave in two days.</Accordion.Content>
          </Accordion.Item>
        </Accordion.Root>
      );
    case 'slider':
      return (
        <Slider.Root aria-label="Volume" {...all}>
          <Slider.Track>
            <Slider.Range />
            <Slider.Thumb />
          </Slider.Track>
        </Slider.Root>
      );
    case 'switch':
      return <Switch {...all}>Alerts</Switch>;
    case 'form-field':
      return <FormField {...all} />;
    case 'textarea':
      return <Textarea aria-label="Notes" {...all} />;
    default:
      return <Badge content={3} {...all} />;
  }
};

describe('theme options of the design match', () => {
  it.each([
    ['button', 'size', 'data-size', components.button.size.values],
    ['icon-button', 'size', 'data-size', components['icon-button'].size.values],
    ['avatar', 'size', 'data-size', components.avatar.size.values],
    ['avatar-group', 'size', 'data-size', components['avatar-group'].size.values],
    ['avatar-label', 'size', 'data-size', components['avatar-label'].size.values],
    ['accordion', 'size', 'data-size', components.accordion.size.values],
    ['avatar', 'color', 'data-cck-color', components.avatar.color.values],
    ['slider', 'size', 'data-size', components.slider.size.values],
    ['slider', 'color', 'data-cck-color', components.slider.color.values],
    ['switch', 'variant', 'data-variant', components.switch.variant.values],
    ['form-field', 'width', 'data-width', components['form-field'].width.values],
  ] as const)('the %s %s prop renders %s for every value', (id, option, name, values) => {
    for (const value of values) {
      render(themed(make(id, { [option]: value })));
      expect(attr(id, name)).toBe(value);
      cleanup();
    }
  });

  it('lists the new values: xs and xl, xl and lg', () => {
    expect(components.button.size.values).toEqual(['xs', 'sm', 'md', 'lg', 'xl']);
    expect(components['icon-button'].size.values).toEqual(['xs', 'sm', 'md', 'lg', 'xl']);
    expect(components.avatar.size.values).toEqual(['xs', 'sm', 'md', 'lg', 'xl']);
    expect(components.accordion.size.values).toEqual(['sm', 'md', 'lg']);
  });

  it.each([
    ['avatar', 'data-cck-color', 'neutral'],
    ['slider', 'data-size', 'md'],
    ['slider', 'data-cck-color', 'brand'],
    ['switch', 'data-variant', 'contained'],
    ['form-field', 'data-width', null],
    ['badge', 'data-cck-color', 'brand'],
    ['textarea', 'data-resize', ''],
  ] as const)('the %s renders the default of %s: %s', (id, name, expected) => {
    render(themed(make(id, {})));
    expect(attr(id, name)).toBe(expected);
  });

  it.each([
    ['avatar', 'color', 'data-cck-color'],
    ['slider', 'size', 'data-size'],
    ['slider', 'color', 'data-cck-color'],
    ['switch', 'variant', 'data-variant'],
    ['form-field', 'width', 'data-width'],
  ] as const)('the %s %s prop removes %s with null', (id, option, name) => {
    render(themed(make(id, { [option]: null })));
    expect(attr(id, name)).toBeNull();
  });

  it.each([
    ['unset', undefined, ''],
    ['true', true, ''],
    ['false', false, null],
    ['null', null, null],
  ] as const)('the textarea resize prop %s renders data-resize %j', (_name, value, expected) => {
    render(themed(make('textarea', { resize: value })));
    expect(attr('textarea', 'data-resize')).toBe(expected);
  });

  it('lets a provider override win over the default, and the prop over the override', () => {
    render(
      <ThemeProvider
        themeConfig={cocokitsThemeConfig}
        overrides={{ switch: { variant: 'rail' }, avatar: { color: 'info' } }}
      >
        {make('switch', {})}
        {make('avatar', {})}
      </ThemeProvider>,
    );
    expect(attr('switch', 'data-variant')).toBe('rail');
    expect(attr('avatar', 'data-cck-color')).toBe('info');
    cleanup();
    render(
      <ThemeProvider themeConfig={cocokitsThemeConfig} overrides={{ switch: { variant: 'rail' } }}>
        {make('switch', { variant: 'contained' })}
      </ThemeProvider>,
    );
    expect(attr('switch', 'data-variant')).toBe('contained');
  });

  it('renders no theme attribute without a theme provider', () => {
    render(
      <>
        {make('switch', {})}
        {make('form-field', {})}
        {make('textarea', {})}
        {make('avatar', {})}
      </>,
    );
    expect(attr('switch', 'data-variant')).toBeNull();
    expect(attr('form-field', 'data-width')).toBeNull();
    expect(attr('textarea', 'data-resize')).toBeNull();
    expect(attr('avatar', 'data-cck-color')).toBeNull();
  });
});

describe('theme options of the progress', () => {
  const { progress } = components;
  const bar = (props: Record<string, unknown>): ReactElement => (
    <Progress.Root data-testid="progress" aria-label="Upload" value={40} {...props}>
      <Progress.Label>Upload</Progress.Label>
      <Progress.Track>
        <Progress.Indicator />
      </Progress.Track>
      <Progress.Value />
    </Progress.Root>
  );
  const part = (name: string): Element | null => screen.getByTestId('progress').querySelector(`.cck-progress__${name}`);

  it('lists the five options with their values', () => {
    expect(progress.shape.values).toEqual(['bar', 'circle']);
    expect(progress.size.values).toEqual(['xs', 'sm', 'md', 'lg']);
    expect(progress.color.values).toEqual(['brand', 'info', 'success', 'warning', 'danger', 'contrast']);
    expect(progress.animation.values).toEqual(['loop', 'elastic', 'pulse']);
    expect(progress.speed.values).toEqual(['normal', 'slow', 'fast']);
  });

  it('renders the defaults: data-shape on every part, data-animation on the indicator only', () => {
    render(themed(bar({})));
    const root = screen.getByTestId('progress');
    expect(root.getAttribute('data-shape')).toBe('bar');
    expect(root.getAttribute('data-size')).toBe('md');
    expect(root.getAttribute('data-cck-color')).toBe('brand');
    expect(root.getAttribute('data-speed')).toBe('normal');
    expect(root.hasAttribute('data-animation')).toBe(false);
    for (const name of ['track', 'indicator', 'label', 'value']) {
      expect(part(name)?.getAttribute('data-shape'), name).toBe('bar');
    }
    expect(part('indicator')?.getAttribute('data-animation')).toBe('loop');
    expect(part('track')?.hasAttribute('data-animation')).toBe(false);
  });

  it.each([
    ['shape', 'data-shape'],
    ['size', 'data-size'],
    ['color', 'data-cck-color'],
    ['speed', 'data-speed'],
  ] as const)('the %s prop renders %s for every value and null removes it', (option, name) => {
    for (const value of progress[option].values) {
      render(themed(bar({ [option]: value })));
      expect(attr('progress', name)).toBe(value);
      cleanup();
    }
    render(themed(bar({ [option]: null })));
    expect(attr('progress', name)).toBeNull();
  });

  it('renders the animation prop on the indicator and every shape on every part', () => {
    render(themed(bar({ animation: 'pulse', shape: 'circle' })));
    expect(part('indicator')?.getAttribute('data-animation')).toBe('pulse');
    expect(part('value')?.getAttribute('data-shape')).toBe('circle');
  });

  it('lets a provider override win over the default, and the prop over the override', () => {
    render(
      <ThemeProvider themeConfig={cocokitsThemeConfig} overrides={{ progress: { shape: 'circle', speed: 'slow' } }}>
        {bar({})}
      </ThemeProvider>,
    );
    expect(attr('progress', 'data-shape')).toBe('circle');
    expect(attr('progress', 'data-speed')).toBe('slow');
    cleanup();
    render(
      <ThemeProvider themeConfig={cocokitsThemeConfig} overrides={{ progress: { shape: 'circle' } }}>
        {bar({ shape: 'bar' })}
      </ThemeProvider>,
    );
    expect(attr('progress', 'data-shape')).toBe('bar');
  });

  it('renders no theme attribute without a theme provider', () => {
    render(bar({}));
    expect(attr('progress', 'data-shape')).toBeNull();
    expect(part('indicator')?.hasAttribute('data-animation')).toBe(false);
  });
});
