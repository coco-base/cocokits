import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { treeAnatomy } from '@cocokits/machines/tree';
import { describe, expect, it } from 'vitest';
import { Host } from './fixtures';
import { item, keys, must } from './queries';

const { classes } = treeAnatomy;

describe('Tree rendered contract', () => {
  it('renders each part with its class on its tag and the items as children of the root', async () => {
    const { container } = await render(Host, { inputs: {} });
    const root = must(container.querySelector(`.${classes.root}`));
    expect(root.tagName).toBe('CCK-TREE');
    expect(root.getAttribute('role')).toBe('tree');
    expect(root.getAttribute('tabindex')).toBe('-1');
    const items = container.querySelectorAll(`.${classes.item}`);
    expect(items).toHaveLength(4);
    for (const own of items) {
      expect(own.tagName).toBe('CCK-TREE-ITEM');
      expect(own.parentElement).toBe(root);
      expect(own.getAttribute('role')).toBe('treeitem');
    }
    const indicator = must(container.querySelector(`.${classes.itemIndicator}`));
    expect(indicator.tagName).toBe('CCK-TREE-ITEM-INDICATOR');
    expect(indicator.getAttribute('aria-hidden')).toBe('true');
  });

  it.each([
    ['none', null],
    ['single', null],
    ['multiple', 'true'],
  ] as const)('reads aria-multiselectable in %s', async (mode, expected) => {
    const { container, fixture } = await render(Host);
    fixture.componentInstance.mode.set(mode);
    await fixture.whenStable();
    expect(must(container.querySelector('[role="tree"]')).getAttribute('aria-multiselectable')).toBe(expected);
  });

  it('gives the author the visible nodes in order, with the text from node.item', async () => {
    const { fixture } = await render(Host);
    expect(keys()).toEqual(['src', 'docs', 'lock', 'later']);
    fixture.componentInstance.expanded.set(['src', 'app']);
    await fixture.whenStable();
    expect(keys()).toEqual(['src', 'app', 'main', 'util', 'index', 'docs', 'lock', 'later']);
    expect(item('main').textContent.trim()).toBe('main.ts');
    expect(item('main').getAttribute('aria-level')).toBe('3');
    expect(item('main').getAttribute('aria-posinset')).toBe('1');
    expect(item('main').getAttribute('aria-setsize')).toBe('2');
  });

  it('draws the indicator: hidden on a leaf, default icon, data-expanded follows the item', async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.expanded.set(['src']);
    await fixture.whenStable();
    const indicator = (key: string): HTMLElement => must(item(key).querySelector(`.${classes.itemIndicator}`));
    expect(indicator('index').hasAttribute('hidden')).toBe(true);
    expect(indicator('docs').hasAttribute('hidden')).toBe(false);
    expect(indicator('docs').hasAttribute('data-expanded')).toBe(false);
    expect(indicator('src').hasAttribute('data-expanded')).toBe(true);
    expect(indicator('src').querySelector('cck-svg-icon')).not.toBeNull();
  });

  it('keeps the props off the DOM and has one tab stop', async () => {
    const { container, fixture } = await render(Host);
    const stops = (): number => container.querySelectorAll('[tabindex="0"]').length;
    expect(stops()).toBe(1);
    expect(item('src').getAttribute('tabindex')).toBe('0');
    for (const name of ['node', 'disabled', 'expandable', 'textValue', 'items', 'selectionMode', 'getKey']) {
      for (const element of container.querySelectorAll('cck-tree, cck-tree-item')) {
        expect(element.getAttribute(name)).toBeNull();
        expect(element.getAttribute(name.toLowerCase())).toBeNull();
      }
    }
    const user = userEvent.setup();
    await user.click(item('docs'));
    expect(stops()).toBe(1);
    expect(item('docs').getAttribute('tabindex')).toBe('0');
    await user.keyboard('{ArrowUp}');
    expect(item('src').getAttribute('tabindex')).toBe('0');
    expect(stops()).toBe(1);
    fixture.componentInstance.nodeConfig.set((node) => ({ disabled: node.key === 'src' }));
    await fixture.whenStable();
    expect(stops()).toBe(1);
    expect(item('docs').getAttribute('tabindex')).toBe('0');
  });
});

describe('Tree pointer', () => {
  it('opens a folder with a click and does not select from the indicator', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.mode.set('single');
    await fixture.whenStable();
    const user = userEvent.setup();
    await user.click(must(item('src').querySelector('cck-tree-item-indicator')));
    expect(item('src').getAttribute('aria-expanded')).toBe('true');
    expect(keys()).toContain('app');
    expect(host.value()).toEqual([]);
    await user.click(item('docs'));
    expect(host.value()).toEqual(['docs']);
    expect(item('docs').getAttribute('aria-selected')).toBe('true');
    expect(item('docs').getAttribute('aria-expanded')).toBe('true');
    expect(host.log).toEqual(['expanded src', 'value docs', 'expanded src,docs']);
  });

  it('adds and removes keys in multiple mode', async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.mode.set('multiple');
    await fixture.whenStable();
    const user = userEvent.setup();
    await user.click(item('lock'));
    expect(fixture.componentInstance.value()).toEqual([]);
    await user.click(item('docs'));
    await user.click(item('src'));
    await user.click(item('docs'));
    expect(fixture.componentInstance.value()).toEqual(['src']);
  });

  it.each(['single', 'multiple'] as const)('ignores clicks on a disabled node in %s', async (mode) => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.mode.set(mode);
    host.items.set([{ id: 'lockdir', name: 'lockdir', locked: true, children: [{ id: 'kid', name: 'kid' }] }]);
    await fixture.whenStable();
    const user = userEvent.setup();
    await user.click(item('lockdir'));
    await user.click(must(item('lockdir').querySelector('cck-tree-item-indicator')));
    expect(item('lockdir').getAttribute('aria-expanded')).toBe('false');
    expect(item('lockdir').hasAttribute('aria-selected')).toBe(false);
    expect(document.activeElement).toBe(document.body);
    expect(host.log).toEqual([]);
  });

  it('opens an expandable node without children and renders no child', async () => {
    const { fixture } = await render(Host);
    const user = userEvent.setup();
    await user.click(item('later'));
    expect(item('later').getAttribute('aria-expanded')).toBe('true');
    expect(fixture.componentInstance.log).toEqual(['expanded later']);
    expect(keys()).toEqual(['src', 'docs', 'lock', 'later']);
  });

  it('fires no event for a value the parent sets, and a bound list follows the parent', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.mode.set('single');
    host.value.set(['docs']);
    host.expanded.set(['src']);
    await fixture.whenStable();
    expect(item('docs').getAttribute('aria-selected')).toBe('true');
    expect(item('src').getAttribute('aria-expanded')).toBe('true');
    expect(host.log).toEqual([]);
  });
});
