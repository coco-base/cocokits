// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, render } from '@testing-library/vue';
import { afterEach, describe, expect, it } from 'vitest';
import { checkboxOf, item, treeFixture, type TreeFixture } from './fixtures';

afterEach(cleanup);

function mount(start?: Parameters<typeof treeFixture>[0]): TreeFixture {
  const fixture = treeFixture({
    mode: 'multiple',
    checkbox: true,
    expanded: ['src', 'app'],
    ...start,
  });
  render(fixture.Host);
  return fixture;
}

describe('TreeItemCheckbox', () => {
  it('is hidden unless the mode is multiple, and is aria-hidden', () => {
    mount({ mode: 'single' });
    expect(checkboxOf('docs').hasAttribute('hidden')).toBe(true);
    cleanup();
    mount();
    expect(checkboxOf('docs').hasAttribute('hidden')).toBe(false);
    expect(checkboxOf('docs').getAttribute('aria-hidden')).toBe('true');
  });

  it('selects the node alone without a cascade, never opens it, and keeps aria-selected', async () => {
    const { log } = mount();
    await userEvent.click(checkboxOf('docs'));
    expect(log).toEqual(['value docs']);
    expect(item('docs').getAttribute('aria-expanded')).toBe('false');
    expect(item('docs').getAttribute('aria-selected')).toBe('true');
    expect(item('docs').hasAttribute('aria-checked')).toBe(false);
  });

  it('propagates to the descendants with one value event and sets aria-checked', async () => {
    const { log } = mount({ root: { 'aria-label': 'Files', propagateSelect: true } });
    await userEvent.click(checkboxOf('app'));
    expect(log).toHaveLength(1);
    expect(log[0]?.split(' ')[1]?.split(',').sort()).toEqual(['app', 'main', 'util']);
    expect(item('main').getAttribute('aria-checked')).toBe('true');
    expect(item('main').hasAttribute('aria-selected')).toBe(false);
    expect(checkboxOf('main').hasAttribute('data-selected')).toBe(true);
    await userEvent.click(checkboxOf('app'));
    expect(log[1]).toBe('value ');
  });

  it('bubbles to the ancestors and marks a partly selected parent indeterminate', async () => {
    const { log } = mount({ root: { 'aria-label': 'Files', bubbleSelect: true } });
    await userEvent.click(checkboxOf('main'));
    expect(log).toEqual(['value main']);
    expect(item('app').getAttribute('aria-checked')).toBe('mixed');
    expect(item('app').hasAttribute('data-indeterminate')).toBe(true);
    expect(checkboxOf('app').hasAttribute('data-indeterminate')).toBe(true);
    await userEvent.click(checkboxOf('util'));
    expect(log).toHaveLength(2);
    expect(log[1]?.split(' ')[1]?.split(',').sort()).toEqual(['app', 'main', 'util']);
    expect(item('app').getAttribute('aria-checked')).toBe('true');
    expect(item('app').hasAttribute('data-indeterminate')).toBe(false);
  });

  it('cascades through a closed folder', async () => {
    const { log } = mount({ expanded: [], root: { 'aria-label': 'Files', propagateSelect: true } });
    await userEvent.click(checkboxOf('src'));
    expect(log[0]?.split(' ')[1]?.split(',').sort()).toEqual(['app', 'index', 'main', 'src', 'util']);
    expect(item('src').getAttribute('aria-expanded')).toBe('false');
  });

  it('draws no default icon in an indeterminate node, also while it stays selected', async () => {
    mount({ root: { 'aria-label': 'Files', propagateSelect: true } });
    await userEvent.click(checkboxOf('app'));
    expect(checkboxOf('app').querySelector('svg')).not.toBeNull();
    await userEvent.click(checkboxOf('main'));
    expect(checkboxOf('app').hasAttribute('data-selected')).toBe(true);
    expect(checkboxOf('app').hasAttribute('data-indeterminate')).toBe(true);
    expect(checkboxOf('app').querySelector('svg')).toBeNull();
    expect(checkboxOf('util').querySelector('svg')).not.toBeNull();
  });

  it('draws the check icon only in a selected node, and an author value cannot replace the state', () => {
    mount({ value: ['docs'], root: { 'aria-label': 'Files' } });
    expect(checkboxOf('docs').querySelector('svg')).not.toBeNull();
    expect(checkboxOf('lock').querySelector('svg')).toBeNull();
    expect(checkboxOf('docs').getAttribute('aria-hidden')).toBe('true');
  });
});
