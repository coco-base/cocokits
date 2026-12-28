// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/vue';
import { h, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { must, root, segment, stubTopLayer, trigger } from './fixtures';
import { at, listGone, listShown, openFromTrigger, outside, parts, renderPicker, type Host } from './harness';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const inForm = (picker: () => VNode): VNode => h('form', [picker()]);

/** Opens the list and forgets the report of the opening. */
async function openList(host: Host): Promise<void> {
  await openFromTrigger(host);
  host.log.length = 0;
}
const choose = (host: Host, name: string): Promise<void> => host.user.click(screen.getByRole('option', { name }));

describe('TimePicker optionSelected', () => {
  it('comes after the value and the open change for another time, with the day of the value', async () => {
    const host = renderPicker({ value: at(10, 0, 20) });
    await openList(host);
    await choose(host, '9:30 AM');
    expect(host.log).toEqual(['value', 'open', 'optionSelected']);
    expect(host.chosen.map(parts)).toEqual(['5 9:30:20.0']);
  });

  it('comes after the open change for the current time, with no value change', async () => {
    const value = at(10, 0);
    const host = renderPicker({ value });
    await openList(host);
    await choose(host, '10:00 AM');
    expect(host.log).toEqual(['open', 'optionSelected']);
    expect(host.chosen).toEqual([value]);
    expect(host.chosen[0]).not.toBe(value);
    expect(host.value()).toBe(value);
  });

  it.each([{ keys: '{Enter}' }, { keys: ' ' }])('comes for $keys on the highlight', async ({ keys }) => {
    const host = renderPicker({ value: at(10, 0) });
    await openList(host);
    await host.user.keyboard(`{ArrowDown}${keys}`);
    expect(host.log).toEqual(['value', 'open', 'optionSelected']);
    expect(host.chosen).toEqual([at(10, 30)]);
  });

  it('does not come for Escape, a blur, typing, a write or a form reset', async () => {
    const host = renderPicker({ value: at(10, 0), wrap: inForm });
    await openList(host);
    await host.user.keyboard('{ArrowDown}{Escape}');
    await listGone();
    await openFromTrigger(host);
    outside().focus();
    await listGone();
    segment('minute').focus();
    await host.user.keyboard('{ArrowUp}');
    await host.setValue(at(9, 30));
    must(root().closest('form')).reset();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(host.value()).toEqual(at(10, 0));
    expect(host.chosen).toEqual([]);
  });

  it('comes once per choice, also when the parent keeps the list open', async () => {
    const host = renderPicker({ value: at(10, 0), props: { open: true } });
    await listShown();
    trigger().focus();
    await choose(host, '9:30 AM');
    expect(host.log).toEqual(['value', 'open', 'optionSelected']);
    await choose(host, '10:30 AM');
    expect(host.chosen).toEqual([at(9, 30), at(10, 30)]);
    expect(screen.getByRole('listbox')).toBeTruthy();
  });
});
