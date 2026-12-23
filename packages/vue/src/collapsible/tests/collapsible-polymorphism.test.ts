// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { defineComponent, h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CollapsibleContent, CollapsibleIndicator, CollapsibleRoot, CollapsibleTrigger } from '../index';
import { pick } from '../../internal/tests/mount-helpers';
import { mountView } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const Pill = defineComponent({
  inheritAttrs: false,
  setup:
    (_props, { attrs, slots }) =>
    () =>
      h('button', attrs, slots.default?.()),
});

const trigger = (): HTMLElement => pick(document.body, '.cck-collapsible__trigger');
const content = (): HTMLElement => pick(document.body, '.cck-collapsible__content');

describe('Collapsible as and asChild', () => {
  it('renders the tags given to the root, the content and the indicator', async () => {
    mountView(() =>
      h(CollapsibleRoot, { as: 'section', defaultOpen: true }, () => [
        h(CollapsibleTrigger, null, () => ['A', h(CollapsibleIndicator, { as: 'i' })]),
        h(CollapsibleContent, { as: 'article' }, () => 'x'),
      ]),
    );
    await nextTick();
    expect(document.querySelector('section.cck-collapsible')).not.toBeNull();
    expect(document.querySelector('article.cck-collapsible__content')?.id).toBe(
      trigger().getAttribute('aria-controls'),
    );
    expect(document.querySelector('i.cck-collapsible__indicator')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('merges the trigger onto a composed button and keeps the state markers', async () => {
    mountView(() =>
      h(CollapsibleRoot, { defaultOpen: true }, () => [
        h(CollapsibleTrigger, { asChild: true }, () => h(Pill, { class: 'mine', 'aria-expanded': 'x' }, () => 'A')),
        h(CollapsibleContent, null, () => 'x'),
      ]),
    );
    await nextTick();
    const element = screen.getByRole('button', { name: 'A' });
    expect(element.className).toContain('mine');
    expect(element.className).toContain('cck-collapsible__trigger');
    expect(element.getAttribute('aria-expanded')).toBe('true');
    await userEvent.click(element);
    expect(element.getAttribute('aria-expanded')).toBe('false');
  });

  it('merges the content onto its child', async () => {
    mountView(() =>
      h(CollapsibleRoot, { defaultOpen: true }, () => [
        h(CollapsibleTrigger, null, () => 'A'),
        h(CollapsibleContent, { asChild: true }, () => h('section', { class: 'child' }, 'x')),
      ]),
    );
    await nextTick();
    expect(content().tagName).toBe('SECTION');
    expect(content().className).toContain('child');
    expect(content().getAttribute('data-state')).toBe('open');
  });

  it('gives a trigger rendered as another tag the button role, a tab stop, Enter and Space, and aria-disabled', async () => {
    mountView(() => [
      h(CollapsibleRoot, null, () => [
        h(CollapsibleTrigger, { as: 'div' }, () => 'A'),
        h(CollapsibleContent, null, () => 'x'),
      ]),
    ]);
    const element = trigger();
    expect(element.tagName).toBe('DIV');
    expect(element.getAttribute('role')).toBe('button');
    expect(element.getAttribute('tabindex')).toBe('0');
    expect(element.hasAttribute('type')).toBe(false);
    element.focus();
    await userEvent.keyboard('{Enter}');
    expect(element.getAttribute('aria-expanded')).toBe('true');
    await userEvent.keyboard(' ');
    expect(element.getAttribute('aria-expanded')).toBe('false');
    await userEvent.click(element);
    expect(element.getAttribute('aria-expanded')).toBe('true');
  });

  it('marks a disabled non-native trigger aria-disabled and ignores clicks and keys', async () => {
    mountView(() => [
      h(CollapsibleRoot, { disabled: true }, () => [
        h(CollapsibleTrigger, { as: 'div' }, () => 'A'),
        h(CollapsibleContent, null, () => 'x'),
      ]),
    ]);
    const element = trigger();
    expect(element.getAttribute('aria-disabled')).toBe('true');
    expect(element.hasAttribute('disabled')).toBe(false);
    await userEvent.click(element);
    element.focus();
    element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await nextTick();
    expect(element.getAttribute('aria-expanded')).toBe('false');
  });
});

describe('Collapsible non-native trigger keys and tab stop', () => {
  const mountTrigger = (attrs: Record<string, unknown>, disabled = false): HTMLElement => {
    mountView(() =>
      h(CollapsibleRoot, { disabled }, () => [
        h(CollapsibleTrigger, attrs, () => 'A'),
        h(CollapsibleContent, null, () => 'x'),
      ]),
    );
    return trigger();
  };
  const expanded = (): string | null => trigger().getAttribute('aria-expanded');

  it('toggles on the keyup of Space, not on its keydown', async () => {
    const user = userEvent.setup();
    mountTrigger({ as: 'div' }).focus();
    await user.keyboard('[Space>]');
    expect(expanded()).toBe('false');
    await user.keyboard('[/Space]');
    expect(expanded()).toBe('true');
  });

  it.each(['{Enter}', ' '])('lets a consumer click listener veto the key %j', async (key) => {
    const onClick = vi.fn((event: Event) => {
      event.preventDefault();
    });
    mountTrigger({ as: 'div', onClick }).focus();
    await userEvent.keyboard(key);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(expanded()).toBe('false');
  });

  it.each([
    { name: 'enabled non-native', attrs: { as: 'div' }, disabled: false, tabindex: '0' },
    { name: 'enabled non-native with its own', attrs: { as: 'div', tabindex: '3' }, disabled: false, tabindex: '3' },
    { name: 'enabled native with its own', attrs: { tabindex: '3' }, disabled: false, tabindex: '3' },
    { name: 'disabled non-native', attrs: { as: 'div' }, disabled: true, tabindex: '-1' },
    { name: 'disabled non-native with its own', attrs: { as: 'div', tabindex: '3' }, disabled: true, tabindex: '-1' },
  ])('sets the tab stop: $name', ({ attrs, disabled, tabindex }) => {
    expect(mountTrigger(attrs, disabled).getAttribute('tabindex')).toBe(tabindex);
  });
});

describe('Collapsible slot prop', () => {
  it('gives the root slot the open state, which follows the clicks', async () => {
    mountView(() =>
      h(CollapsibleRoot, null, {
        default: ({ open }: { open: boolean }) => [
          h(CollapsibleTrigger, null, () => (open ? 'Hide' : 'Show')),
          h(CollapsibleContent, null, () => 'x'),
        ],
      }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Show' }));
    expect(screen.getByRole('button', { name: 'Hide' }).getAttribute('aria-expanded')).toBe('true');
  });
});
