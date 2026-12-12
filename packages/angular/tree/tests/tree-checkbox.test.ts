import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Host } from './fixtures';
import { item, must } from './queries';

const checkbox = (key: string): HTMLElement => must(item(key).querySelector('cck-tree-item-checkbox'));

async function setup(propagate: boolean, bubble: boolean) {
  const { fixture } = await render(Host);
  const host = fixture.componentInstance;
  host.mode.set('multiple');
  host.propagate.set(propagate);
  host.bubble.set(bubble);
  host.expanded.set(['src', 'app']);
  await fixture.whenStable();
  return { fixture, host, user: userEvent.setup() };
}

describe('Tree checkbox', () => {
  it('is hidden unless the mode is multiple', async () => {
    const { fixture } = await render(Host);
    expect(checkbox('docs').hasAttribute('hidden')).toBe(true);
    fixture.componentInstance.mode.set('multiple');
    await fixture.whenStable();
    expect(checkbox('docs').hasAttribute('hidden')).toBe(false);
    expect(checkbox('docs').getAttribute('aria-hidden')).toBe('true');
  });

  it('selects the node alone without a cascade and never opens it', async () => {
    const { host, user } = await setup(false, false);
    await user.click(checkbox('docs'));
    expect(host.value()).toEqual(['docs']);
    expect(item('docs').getAttribute('aria-expanded')).toBe('false');
    expect(item('docs').hasAttribute('aria-checked')).toBe(false);
  });

  it('propagates to the descendants and sets aria-checked', async () => {
    const { host, user } = await setup(true, false);
    await user.click(checkbox('app'));
    expect(host.value()).toEqual(expect.arrayContaining(['app', 'main', 'util']));
    expect(item('main').getAttribute('aria-checked')).toBe('true');
    expect(checkbox('main').hasAttribute('data-selected')).toBe(true);
  });

  it('bubbles to the ancestors and marks a partly selected parent indeterminate', async () => {
    const { host, user } = await setup(false, true);
    await user.click(checkbox('main'));
    expect(host.value()).toEqual(['main']);
    expect(item('app').getAttribute('aria-checked')).toBe('mixed');
    expect(item('app').hasAttribute('data-indeterminate')).toBe(true);
    expect(checkbox('app').hasAttribute('data-indeterminate')).toBe(true);
    await user.click(checkbox('util'));
    expect(host.value()).toEqual(expect.arrayContaining(['main', 'util', 'app']));
    expect(item('app').getAttribute('aria-checked')).toBe('true');
    expect(item('app').hasAttribute('data-indeterminate')).toBe(false);
  });
});
