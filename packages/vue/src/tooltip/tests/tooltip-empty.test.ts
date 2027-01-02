// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { h, ref, shallowRef, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TooltipContent, TooltipRoot, TooltipTrigger } from '../index';
import { elapse, isOpen, mountView, setup, stubOverlayBrowser, trigger } from './fixtures';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] });
  stubOverlayBrowser();
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Mounts a tooltip with this content, and returns what it reported. */
async function mount(content: () => VNode | undefined, props: Record<string, unknown> = {}): Promise<boolean[]> {
  const reports: boolean[] = [];
  mountView(() =>
    h(TooltipRoot, { delayDuration: 100, 'onUpdate:open': (open: boolean) => reports.push(open), ...props }, () => [
      h(TooltipTrigger, { 'aria-label': 'Copy link' }, () => 'Copy'),
      content(),
    ]),
  );
  await elapse(0);
  return reports;
}

describe('a TooltipContent with nothing to show', () => {
  it.each([
    { name: 'no slot', content: () => h(TooltipContent) },
    { name: 'null', content: () => h(TooltipContent, null, () => null) },
    { name: 'spaces', content: () => h(TooltipContent, null, () => '  ') },
    { name: 'a false condition', content: () => h(TooltipContent, null, () => [false, null]) },
  ])('never opens for the user, and reports nothing: $name', async ({ content }) => {
    const user = setup();
    const reports = await mount(content);
    await user.tab();
    await elapse(200);
    await user.hover(trigger());
    await elapse(200);
    expect(isOpen()).toBe(false);
    expect(reports).toEqual([]);
  });

  it('drops a pending opening when the text goes', async () => {
    const user = setup();
    const text = ref('Hi');
    const reports = await mount(() => h(TooltipContent, null, () => text.value));
    await user.hover(trigger());
    text.value = '';
    await elapse(200);
    text.value = 'Hi';
    await elapse(200);
    expect(isOpen()).toBe(false);
    expect(reports).toEqual([]);
  });

  it.each([
    { how: 'the slot reads a new text', isReadInSlot: true },
    { how: 'the parent passes a new slot', isReadInSlot: false },
  ])('closes an open tooltip with one report when $how', async ({ isReadInSlot }) => {
    const text = shallowRef<string | null>('Hi');
    const reports = await mount(
      () => {
        const now = isReadInSlot ? null : text.value;
        return h(TooltipContent, null, () => (isReadInSlot ? text.value : now));
      },
      { defaultOpen: true },
    );
    expect(isOpen()).toBe(true);
    text.value = null;
    await elapse(0);
    expect(isOpen()).toBe(false);
    expect(reports).toEqual([false]);
    text.value = 'Hi again';
    await elapse(200);
    expect(isOpen()).toBe(false);
    await setup().tab();
    await elapse(0);
    expect(isOpen()).toBe(true);
    expect(reports).toEqual([false, true]);
  });
});

describe('a TooltipContent that has something to show', () => {
  it.each([
    { name: 'an element', content: () => h(TooltipContent, null, () => h('b', 'Hi')) },
    { name: 'the number 0', content: () => h(TooltipContent, null, () => 0) },
    { name: 'its own component', content: () => h(TooltipContent, { as: () => h('p', 'Hi') }) },
    { name: 'HTML', content: () => h(TooltipContent, { innerHTML: '<b>Hi</b>' }) },
  ])('opens: $name', async ({ content }) => {
    const reports = await mount(content, { defaultOpen: true });
    expect(isOpen()).toBe(true);
    expect(reports).toEqual([]);
  });
});

it('opens and closes a TooltipContent that is rendered only while the tooltip is open', async () => {
  const open = ref(false);
  const reports: boolean[] = [];
  mountView(() =>
    h(
      TooltipRoot,
      {
        open: open.value,
        'onUpdate:open': (next: boolean) => {
          reports.push(next);
          open.value = next;
        },
      },
      () => [
        h(TooltipTrigger, { 'aria-label': 'Copy link' }, () => 'Copy'),
        open.value ? h(TooltipContent, null, () => 'Hi') : undefined,
      ],
    ),
  );
  await setup().tab();
  await elapse(0);
  expect(isOpen()).toBe(true);
  trigger().blur();
  await elapse(0);
  expect(isOpen()).toBe(false);
  expect(reports).toEqual([true, false]);
});
