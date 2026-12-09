// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/vue';
import { h, type VNode } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { cocokitsThemeConfig } from '@cocokits/theme-cocokits';
import { CollapsibleContent, CollapsibleIndicator, CollapsibleRoot, CollapsibleTrigger } from '../src/index';
import { themed } from './helpers';

afterEach(cleanup);

const options = cocokitsThemeConfig.components.collapsible;
const make = (props: Record<string, unknown> = {}): VNode =>
  h(CollapsibleRoot, props, () => [
    h(CollapsibleTrigger, null, () => ['Details ', h(CollapsibleIndicator)]),
    h(CollapsibleContent, null, () => 'More details.'),
  ]);
const rootOf = (container: Element): Element | null => container.querySelector('.cck-collapsible');

describe('themed CollapsibleRoot', () => {
  it('renders the config default', () => {
    const { container } = render(themed(() => make()));
    expect(rootOf(container)?.getAttribute('data-toggle-position')).toBe('after');
  });

  it.each(options.togglePosition.values)('the togglePosition prop renders %s', (value) => {
    const { container } = render(themed(() => make({ togglePosition: value })));
    expect(rootOf(container)?.getAttribute('data-toggle-position')).toBe(value);
  });

  it('removes the attribute with null', () => {
    const { container } = render(themed(() => make({ togglePosition: null })));
    expect(rootOf(container)?.hasAttribute('data-toggle-position')).toBe(false);
  });

  it('lets the override win over the default and the prop over the override', () => {
    const overrides = { collapsible: { togglePosition: 'before' } };
    expect(rootOf(render(themed(() => make(), overrides)).container)?.getAttribute('data-toggle-position')).toBe(
      'before',
    );
    cleanup();
    expect(
      rootOf(render(themed(() => make({ togglePosition: 'after' }), overrides)).container)?.getAttribute(
        'data-toggle-position',
      ),
    ).toBe('after');
  });

  it('renders no theme attribute without a theme provider', () => {
    const { container } = render({ render: () => make() });
    expect(rootOf(container)?.hasAttribute('data-toggle-position')).toBe(false);
  });

  it('keeps the model behaviour: v-model:open and defaultOpen', () => {
    const closed = render(themed(() => make()));
    expect(rootOf(closed.container)?.getAttribute('data-state')).toBe('closed');
    cleanup();
    const opened = render(themed(() => make({ defaultOpen: true })));
    expect(rootOf(opened.container)?.getAttribute('data-state')).toBe('open');
  });

  it('draws chevron-down in the indicator', () => {
    const { container } = render(themed(() => make()));
    const icons = [...container.querySelectorAll('.cck-collapsible__indicator .cck-svg-icon')];
    expect(icons.map((icon) => icon.getAttribute('data-icon'))).toEqual(['chevron-down']);
  });
});
