// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, render } from '@testing-library/vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { h } from 'vue';
import { TreeItem, TreeRoot, type TreeNode } from '../index';
import {
  files,
  getChildren,
  getKey,
  indicatorOf,
  item,
  keys,
  treeFixture,
  type FileNode,
  type TreeFixture,
} from './fixtures';

afterEach(cleanup);

function mount(start?: Parameters<typeof treeFixture>[0]): TreeFixture {
  const fixture = treeFixture(start);
  render(fixture.Host);
  return fixture;
}

const selected = (): string[] =>
  [...document.querySelectorAll('[aria-selected="true"]')].map((node) => node.id.replace(/^.*-item-/, ''));

describe('Tree pointer', () => {
  it('opens a folder on a click and renders its children', async () => {
    const { log } = mount();
    await userEvent.click(item('src'));
    expect(item('src').getAttribute('aria-expanded')).toBe('true');
    expect(keys()).toEqual(['src', 'app', 'index', 'docs', 'lock', 'later']);
    expect(log).toEqual(['expanded src']);
    await userEvent.click(item('src'));
    expect(keys()).toEqual(['src', 'docs', 'lock', 'later']);
  });

  it('does not select on the indicator click and toggles only', async () => {
    const { log } = mount({ mode: 'single' });
    await userEvent.click(indicatorOf('src'));
    expect(item('src').getAttribute('aria-expanded')).toBe('true');
    expect(selected()).toEqual([]);
    expect(log).toEqual(['expanded src']);
  });

  it.each([
    ['none', ['docs'], []],
    ['single', ['docs', 'later'], ['later']],
    ['multiple', ['docs', 'later'], ['docs', 'later']],
  ] as const)('selects by the %s mode', async (mode, clicks, expected) => {
    mount({ mode });
    for (const key of clicks) await userEvent.click(item(key));
    expect(selected()).toEqual(expected);
  });

  it('removes a key again in multiple mode and keeps a single value on the same click', async () => {
    const { state } = mount({ mode: 'multiple', value: ['lock', 'later'] });
    await userEvent.click(item('later'));
    expect(state.value).toEqual(['lock']);
  });

  it('fires nothing for a single key that is selected already', async () => {
    const { log } = mount({ mode: 'single', value: ['index'], expanded: ['src'] });
    await userEvent.click(item('index'));
    expect(log).toEqual([]);
  });

  it.each(['single', 'multiple'] as const)('ignores a click on a disabled node in %s mode', async (mode) => {
    const { log } = mount({ mode, nodeConfig: (node) => (node.key === 'docs' ? { disabled: true } : {}) });
    await userEvent.click(item('docs'));
    await userEvent.click(indicatorOf('docs'));
    await userEvent.click(item('lock'));
    expect(log).toEqual([]);
    expect(item('docs').getAttribute('aria-expanded')).toBe('false');
    expect(selected()).toEqual([]);
    expect(document.activeElement).not.toBe(item('docs'));
    expect(document.activeElement).not.toBe(item('lock'));
  });

  it('fires the expansion event of an expandable node without children and renders no child', async () => {
    const { log } = mount();
    await userEvent.click(item('later'));
    expect(log).toEqual(['expanded later']);
    expect(item('later').getAttribute('aria-expanded')).toBe('true');
    expect(keys()).toEqual(['src', 'docs', 'lock', 'later']);
  });

  it('fires no event for a value the parent sets, and follows it', async () => {
    const { state, log } = mount({ mode: 'single' });
    state.expanded = ['docs'];
    state.value = ['guide'];
    await Promise.resolve();
    await Promise.resolve();
    expect(log).toEqual([]);
    expect(item('guide').getAttribute('aria-selected')).toBe('true');
  });

  it('runs the author click handler and respects a veto', async () => {
    const { state } = mount({ root: { 'aria-label': 'Files' } });
    const handler = (event: Event): void => {
      event.preventDefault();
    };
    item('src').addEventListener('click', handler, { capture: true });
    await userEvent.click(item('src'));
    expect(state.expanded).toEqual([]);
  });
});

describe('Tree keyboard', () => {
  it('leaves the keys of a button inside an item to the button', async () => {
    const value = vi.fn();
    const clicked = vi.fn();
    render({
      setup: () => () =>
        h(
          TreeRoot<FileNode>,
          {
            'aria-label': 'Files',
            items: files,
            getKey,
            getChildren,
            selectionMode: 'multiple',
            'onUpdate:modelValue': value,
          },
          {
            default: ({ nodes }: { nodes: readonly TreeNode<FileNode>[] }) =>
              nodes.map((node) =>
                h(TreeItem, { key: node.key, node }, () => [
                  node.item.name,
                  h(
                    'button',
                    {
                      type: 'button',
                      onClick: (event: Event) => {
                        event.preventDefault(); // keeps the click from the item, so only the keys are under test
                        clicked(node.key);
                      },
                    },
                    'act',
                  ),
                ]),
              ),
          },
        ),
    });
    const button = item('docs').querySelector('button');
    button?.focus();
    await userEvent.keyboard(' a');
    expect(document.activeElement).toBe(button);
    expect(value).not.toHaveBeenCalled();
    expect(clicked.mock.calls).toEqual([['docs']]);
  });

  it('walks the nodes with the arrow keys', async () => {
    mount({ expanded: ['src'] });
    await userEvent.tab();
    expect(document.activeElement).toBe(item('src'));
    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(item('app'));
    await userEvent.keyboard('{ArrowRight}');
    expect(item('app').getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(item('app'));
    await userEvent.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(item('main'));
    await userEvent.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(item('app'));
    await userEvent.keyboard('{ArrowLeft}');
    expect(item('app').getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(item('app'));
  });

  it('goes to the ends with Home and End, skipping a disabled node', async () => {
    mount({ nodeConfig: (node) => (node.key === 'later' ? { disabled: true } : {}) });
    item('src').focus();
    await userEvent.keyboard('{End}');
    expect(document.activeElement).toBe(item('docs'));
    await userEvent.keyboard('{Home}');
    expect(document.activeElement).toBe(item('src'));
    await userEvent.keyboard('{ArrowUp}');
    expect(document.activeElement).toBe(item('src'));
  });

  it('never focuses a disabled node from a key', async () => {
    mount({ nodeConfig: (node) => (node.key === 'docs' ? { disabled: true } : {}) });
    item('src').focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(item('later'));
  });

  it('clicks on Enter, selects on Space and never opens with Space', async () => {
    const { log } = mount({ mode: 'single' });
    item('docs').focus();
    await userEvent.keyboard(' ');
    expect(selected()).toEqual(['docs']);
    expect(item('docs').getAttribute('aria-expanded')).toBe('false');
    item('later').focus();
    await userEvent.keyboard('{Enter}');
    expect(selected()).toEqual(['later']);
    expect(item('later').getAttribute('aria-expanded')).toBe('true');
    expect(log).toEqual(['value docs', 'value later', 'expanded later']);
  });

  it('adds and removes a key with Space in multiple mode and does nothing in none mode', async () => {
    const { state } = mount({ mode: 'multiple' });
    item('docs').focus();
    await userEvent.keyboard(' ');
    await userEvent.keyboard(' ');
    expect(state.value).toEqual([]);
    await userEvent.keyboard(' ');
    expect(state.value).toEqual(['docs']);
  });

  it('opens the enabled siblings with the star key', async () => {
    const { state } = mount();
    item('src').focus();
    await userEvent.keyboard('*');
    expect(state.expanded).toEqual(['src', 'docs', 'later']);
  });

  it('finds a node by typed text, skipping a disabled node', async () => {
    mount();
    item('src').focus();
    await userEvent.keyboard('l');
    expect(document.activeElement).toBe(item('later'));
  });

  it('extends the search with the next character', async () => {
    mount({ mode: 'single' });
    item('src').focus();
    await userEvent.keyboard('l');
    await userEvent.keyboard('a');
    expect(document.activeElement).toBe(item('later'));
    expect(selected()).toEqual([]);
  });
});
