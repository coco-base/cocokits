// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, render } from '@testing-library/vue';
import { afterEach, describe, expect, it } from 'vitest';
import { item, keys, treeFixture } from './fixtures';

afterEach(cleanup);

const mount = (...args: Parameters<typeof treeFixture>): ReturnType<typeof treeFixture> => {
  const fixture = treeFixture(...args);
  render(fixture.Host);
  return fixture;
};

describe('Tree parts', () => {
  it('renders each part with its class and element, the items as direct children of the root', () => {
    mount({ expanded: ['src'] });
    const root = document.querySelector('.cck-tree');
    expect(root?.tagName).toBe('DIV');
    const items = [...document.querySelectorAll('.cck-tree__item')];
    expect(items.length).toBeGreaterThan(0);
    for (const own of items) {
      expect(own.tagName).toBe('DIV');
      expect(own.parentElement).toBe(root);
    }
    const indicator = document.querySelector('.cck-tree__item-indicator');
    expect(indicator?.tagName).toBe('SPAN');
    expect(indicator?.parentElement).toBe(items[0]);
  });

  it.each([
    ['none', null],
    ['single', null],
    ['multiple', 'true'],
  ] as const)('sets the root attributes in %s mode', (mode, multiselectable) => {
    mount({ mode });
    const root = document.querySelector('.cck-tree');
    expect(root?.getAttribute('role')).toBe('tree');
    expect(root?.getAttribute('tabindex')).toBe('-1');
    expect(root?.getAttribute('aria-multiselectable')).toBe(multiselectable);
  });

  it('gives the loop exactly the visible nodes in order, with their text', () => {
    mount({ expanded: ['src'] });
    expect(keys()).toEqual(['src', 'app', 'index', 'docs', 'lock', 'later']);
    expect(item('index').textContent).toBe('index.ts');
    expect(item('app').getAttribute('aria-level')).toBe('2');
    expect(item('app').getAttribute('aria-setsize')).toBe('2');
    expect(item('app').getAttribute('aria-posinset')).toBe('1');
    expect(item('app').style.getPropertyValue('--tree-level')).toBe('2');
  });

  it('writes no attribute named after a prop of the parts', () => {
    mount({ mode: 'multiple', expanded: ['src'] });
    const names = ['node', 'disabled', 'expandable', 'textvalue', 'items', 'selectionmode', 'getkey', 'nodeconfig'];
    for (const element of document.querySelectorAll('.cck-tree, .cck-tree__item, .cck-tree__item-indicator')) {
      for (const name of names) expect(element.getAttribute(name)).toBeNull();
    }
  });

  it('renders the indicator: decorative, hidden on a leaf, following its item', () => {
    mount({ expanded: ['src'] });
    const indicator = (key: string): Element | null => item(key).querySelector('.cck-tree__item-indicator');
    expect(indicator('src')?.getAttribute('aria-hidden')).toBe('true');
    expect(indicator('src')?.hasAttribute('hidden')).toBe(false);
    expect(indicator('src')?.hasAttribute('data-expanded')).toBe(true);
    expect(indicator('docs')?.hasAttribute('data-expanded')).toBe(false);
    expect(indicator('index')?.hasAttribute('hidden')).toBe(true);
    expect(indicator('src')?.querySelector('svg, [data-icon-name], .cck-svg-icon')).not.toBeNull();
  });
});

describe('Tree items', () => {
  it('sets the state attributes of an item', () => {
    mount({ mode: 'single', value: ['docs'], expanded: ['src'] });
    expect(item('src').getAttribute('aria-expanded')).toBe('true');
    expect(item('docs').getAttribute('aria-expanded')).toBe('false');
    expect(item('index').hasAttribute('aria-expanded')).toBe(false);
    expect(item('docs').getAttribute('aria-selected')).toBe('true');
    expect(item('src').getAttribute('aria-selected')).toBe('false');
    expect(item('docs').hasAttribute('data-selected')).toBe(true);
    expect(item('src').hasAttribute('data-expanded')).toBe(true);
    expect(item('src').hasAttribute('data-expandable')).toBe(true);
    expect(item('lock').getAttribute('aria-disabled')).toBe('true');
    expect(item('lock').hasAttribute('data-disabled')).toBe(true);
    expect(item('lock').hasAttribute('aria-selected')).toBe(false);
  });

  it('has no aria-selected in none mode and says an expandable node without children can open', () => {
    mount();
    expect(item('src').hasAttribute('aria-selected')).toBe(false);
    expect(item('later').getAttribute('aria-expanded')).toBe('false');
    expect(item('later').hasAttribute('data-expandable')).toBe(true);
  });

  it('has exactly one tab stop: the first enabled node, then the selected one, then the active one', async () => {
    const { state } = mount({ mode: 'single', value: ['docs'] });
    expect(document.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    expect(item('docs').getAttribute('tabindex')).toBe('0');
    state.value = [];
    await userEvent.click(item('later'));
    expect(document.querySelectorAll('.cck-tree__item[tabindex="0"]')).toHaveLength(1);
    expect(item('later').getAttribute('tabindex')).toBe('0');
    item('src').focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(document.querySelectorAll('.cck-tree__item[tabindex="0"]')).toHaveLength(1);
  });

  it('moves the tab stop when the stop is disabled by the item prop', async () => {
    const { state } = mount();
    expect(item('src').getAttribute('tabindex')).toBe('0');
    state.nodeConfig = (node) => ({ disabled: node.key === 'src' });
    await Promise.resolve();
    await Promise.resolve();
    expect(document.querySelectorAll('.cck-tree__item[tabindex="0"]')).toHaveLength(1);
    expect(item('src').getAttribute('tabindex')).toBe('-1');
    expect(item('docs').getAttribute('tabindex')).toBe('0');
  });
});
