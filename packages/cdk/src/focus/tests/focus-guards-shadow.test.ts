// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { connectFocusGuards } from '../index';
import { must } from './helpers';

afterEach(() => {
  document.body.innerHTML = '';
});

/** A popup, its trigger and the button after it, all in one shadow root. */
function setup(loop: boolean, mode: ShadowRootMode = 'open') {
  const host = document.body.appendChild(document.createElement('div'));
  const root = host.attachShadow({ mode });
  root.innerHTML =
    '<button id="t">t</button><button id="after">after</button><div id="c" tabindex="-1">' +
    '<span id="g1" tabindex="0"></span><button id="in1">one</button><button id="in2">two</button>' +
    '<span id="g2" tabindex="0"></span></div>';
  const byId = (id: string): HTMLElement => must(root.getElementById(id));
  const guards = connectFocusGuards({
    getContent: () => byId('c'),
    getTrigger: () => byId('t'),
    getGuards: () => [byId('g1'), byId('g2')],
    loop,
  });
  return { root, byId, guards };
}

// The document hears no focus that moves inside one shadow root, so the focus starts inside the popup.
describe.each(['open', 'closed'] as const)('connectFocusGuards in the shadow root: %s', (mode) => {
  it.each([
    { loop: true, from: 'in2', guard: 'g2', to: 'in1' },
    { loop: true, from: 'in1', guard: 'g1', to: 'in2' },
    { loop: false, from: 'in2', guard: 'g2', to: 'after' },
    { loop: false, from: 'in1', guard: 'g1', to: 't' },
  ])('loop $loop: goes from $guard to $to', ({ loop, from, guard, to }) => {
    const { root, byId } = setup(loop, mode);
    byId(from).focus();
    byId(guard).focus();
    expect(root.activeElement).toBe(byId(to));
  });

  it('forwards once when the focus comes from the page', () => {
    const { root, byId } = setup(true, mode);
    const focused = vi.spyOn(byId('in1'), 'focus');
    byId('g2').focus();
    expect(root.activeElement).toBe(byId('in1'));
    expect(focused).toHaveBeenCalledOnce();
  });

  it('stops after destroy', () => {
    const { root, byId, guards } = setup(true, mode);
    guards.destroy();
    byId('in2').focus();
    byId('g2').focus();
    expect(root.activeElement).toBe(byId('g2'));
  });

  it('goes to the page after the root when nothing follows the trigger in it', () => {
    const { root, byId } = setup(false, mode);
    byId('after').remove();
    const page = document.body.appendChild(document.createElement('button'));
    byId('in2').focus();
    byId('g2').focus();
    expect(document.activeElement).toBe(page);
    expect(root.activeElement).toBeNull();
  });

  it('takes the focus off the guard when nothing follows the trigger at all', () => {
    const { root, byId } = setup(false, mode);
    byId('after').remove();
    byId('in2').focus();
    byId('g2').focus();
    expect(root.activeElement).toBeNull();
  });

  it('enters a closed root in a root', () => {
    const { root, byId } = setup(false, mode);
    byId('after').remove();
    const inner = root.appendChild(document.createElement('div')).attachShadow({ mode });
    inner.innerHTML =
      '<button id="t">t</button><button id="next">n</button><div id="c"><span id="g" tabindex="0"></span></div>';
    const find = (id: string): HTMLElement => must(inner.getElementById(id));
    connectFocusGuards({
      getContent: () => find('c'),
      getTrigger: () => find('t'),
      getGuards: () => [null, find('g')],
    });
    find('g').focus();
    expect(inner.activeElement).toBe(find('next'));
  });

  it('listens on the root of the guards while the content is not there', () => {
    const { byId, guards, root } = setup(true, mode);
    guards.destroy();
    let content: HTMLElement | null = null;
    connectFocusGuards({
      getContent: () => content,
      getTrigger: () => byId('t'),
      getGuards: () => [byId('g1'), byId('g2')],
      loop: true,
    });
    content = byId('c');
    byId('in2').focus();
    byId('g2').focus();
    expect(root.activeElement).toBe(byId('in1'));
  });
});
