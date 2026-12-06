// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { defineComponent, h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { collapsibleAnatomy } from '@cocokits/machines/collapsible';
import { CollapsibleContent, CollapsibleIndicator, CollapsibleRoot, CollapsibleTrigger } from '../index';
import { collapsibleView, mountView } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const trigger = (): HTMLElement => screen.getByRole('button', { name: 'Details' });
const content = (): HTMLElement => {
  const element = document.getElementById(trigger().getAttribute('aria-controls') ?? '');
  if (!element) throw new Error('the trigger controls no element');
  return element;
};
const keys = (): string[] => {
  const form = document.forms.item(0);
  if (!form) throw new Error('no form');
  return [...new FormData(form).keys()];
};

describe('Collapsible rendered contract', () => {
  it('renders the four parts with the classes, state and ARIA of the contract, closed by default', async () => {
    const { container } = mountView(collapsibleView());
    await nextTick();
    const root = container.querySelector(`.${collapsibleAnatomy.classes.root}`);
    expect(root?.tagName).toBe('DIV');
    expect(root?.getAttribute('data-state')).toBe('closed');
    expect(root?.hasAttribute('data-disabled')).toBe(false);
    expect(root?.getAttribute('role')).toBeNull();
    expect(trigger().tagName).toBe('BUTTON');
    expect(trigger().getAttribute('type')).toBe('button');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(trigger().className).toContain(collapsibleAnatomy.classes.trigger);
    expect(content().className).toContain(collapsibleAnatomy.classes.content);
    expect(content().getAttribute('role')).toBeNull();
    expect(content().hidden).toBe(true);
    const indicator = trigger().querySelector(`.${collapsibleAnatomy.classes.indicator}`);
    expect(indicator?.tagName).toBe('SPAN');
    expect(indicator?.getAttribute('aria-hidden')).toBe('true');
    expect(indicator?.getAttribute('data-state')).toBe('closed');
  });

  it('starts open from defaultOpen and toggles on a click', async () => {
    mountView(collapsibleView({ root: { defaultOpen: true } }));
    await nextTick();
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(content().hidden).toBe(false);
    expect(content().getAttribute('data-state')).toBe('open');
    await userEvent.click(trigger());
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(content().getAttribute('data-state')).toBe('closed');
    await userEvent.click(trigger());
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(content().hidden).toBe(false);
  });

  it('does nothing when the click handler of the author called preventDefault', async () => {
    mountView(
      collapsibleView({
        trigger: {
          onClick: (event: Event) => {
            event.preventDefault();
          },
        },
      }),
    );
    await userEvent.click(trigger());
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });

  it('disables the trigger: native disabled, data-disabled, no toggle; a bound value still changes it', async () => {
    const open = ref(false);
    mountView(() => [
      h(CollapsibleRoot, { open: open.value, disabled: true }, () => [
        h(CollapsibleTrigger, null, () => 'Details'),
        h(CollapsibleContent, null, () => 'Body'),
      ]),
    ]);
    expect(trigger().hasAttribute('disabled')).toBe(true);
    expect(trigger().hasAttribute('data-disabled')).toBe(true);
    expect(content().hasAttribute('data-disabled')).toBe(true);
    await userEvent.click(trigger());
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    open.value = true;
    await nextTick();
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
  });
});

describe('Collapsible open model', () => {
  it('is controlled when open is bound with a listener: a parent that refuses keeps the value', async () => {
    const update = vi.fn();
    mountView(collapsibleView({ root: { open: false, 'onUpdate:open': update } }));
    await userEvent.click(trigger());
    expect(update).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledWith(true);
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });

  it('emits once per user toggle and nothing for a value the parent writes', async () => {
    const update = vi.fn();
    const open = ref(false);
    mountView(() => [
      h(CollapsibleRoot, { open: open.value, 'onUpdate:open': update }, () => [
        h(CollapsibleTrigger, null, () => 'Details'),
        h(CollapsibleContent, null, () => 'Body'),
      ]),
    ]);
    open.value = true;
    await nextTick();
    open.value = false;
    await nextTick();
    expect(update).not.toHaveBeenCalled();
    await userEvent.click(trigger());
    expect(update).toHaveBeenCalledTimes(1);
  });

  it('keeps its own state when unbound, and gives the root slot the open state', async () => {
    mountView(() => [
      h(CollapsibleRoot, null, {
        default: ({ open }: { open: boolean }) => [
          h(CollapsibleTrigger, null, () => 'Details'),
          h('p', { 'data-testid': 'line' }, String(open)),
          h(CollapsibleContent, null, () => 'Body'),
        ],
      }),
    ]);
    expect(screen.getByTestId('line').textContent).toBe('false');
    await userEvent.click(trigger());
    expect(screen.getByTestId('line').textContent).toBe('true');
  });
});

describe('Collapsible closed content', () => {
  it('keeps the element, hidden, with no child element, no text and no form field', async () => {
    mountView(collapsibleView());
    expect(content().hidden).toBe(true);
    expect(content().childElementCount).toBe(0);
    expect(content().textContent.trim()).toBe('');
    expect(keys()).toEqual([]);
    await userEvent.click(trigger());
    expect(content().querySelector('a')).not.toBeNull();
    expect(keys()).toEqual(['note']);
    await userEvent.click(trigger());
    expect(content().hidden).toBe(true);
    expect(content().childElementCount).toBe(0);
  });

  it('keeps the children and the form field from the first render with forceMount', () => {
    mountView(collapsibleView({ content: { forceMount: true } }));
    expect(content().hidden).toBe(true);
    expect(content().querySelector('a')).not.toBeNull();
    expect(keys()).toEqual(['note']);
  });

  it('loses typed text without forceMount and keeps it with forceMount', async () => {
    for (const forceMount of [false, true]) {
      cleanup();
      mountView(collapsibleView({ root: { defaultOpen: true }, content: { forceMount } }));
      const field = screen.getByLabelText<HTMLInputElement>('Note');
      await userEvent.type(field, 'hello');
      await userEvent.click(trigger());
      await userEvent.click(trigger());
      expect(screen.getByLabelText<HTMLInputElement>('Note').value).toBe(forceMount ? 'hello' : '');
    }
  });
});

describe('Collapsible animation', () => {
  it('writes the size variables on a change after mount, never on the first render', async () => {
    mountView(collapsibleView({ root: { defaultOpen: true } }));
    await nextTick();
    expect(content().style.getPropertyValue('--collapsible-content-height')).toBe('');
    await userEvent.click(trigger());
    expect(content().style.getPropertyValue('--collapsible-content-height')).toBe('0px');
    expect(content().style.getPropertyValue('--collapsible-content-width')).toBe('0px');
  });

  it('keeps the closed content shown until its exit animation has finished', async () => {
    let finish: () => void = () => undefined;
    const finished = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const animation = {
      animationName: 'collapse',
      playState: 'running',
      effect: { getComputedTiming: () => ({ endTime: 100 }) },
      finished,
    };
    mountView(collapsibleView({ root: { defaultOpen: true } }));
    await nextTick();
    const region = content();
    region.getAnimations = (() => [animation]) as unknown as typeof region.getAnimations;
    await userEvent.click(trigger());
    expect(region.getAttribute('data-state')).toBe('closed');
    expect(region.hidden).toBe(false);
    expect(region.querySelector('a')).not.toBeNull();
    finish();
    await vi.waitFor(() => {
      expect(region.hidden).toBe(true);
    });
    expect(region.childElementCount).toBe(0);
  });
});

describe('Collapsible focus when content closes', () => {
  async function focusLink(props: Record<string, unknown> = {}): Promise<HTMLElement> {
    mountView(collapsibleView({ root: { defaultOpen: true, ...props } }));
    await nextTick();
    const link = screen.getByText('Rates');
    link.focus();
    return link;
  }

  it('moves focus to the trigger before the content is hidden when a click closes it', async () => {
    await focusLink();
    // A script click: a pointer press would move focus to the trigger on its own.
    trigger().click();
    await nextTick();
    expect(content().hidden).toBe(true);
    expect(document.activeElement).toBe(trigger());
  });

  it('moves focus when the parent closes the content', async () => {
    const open = ref(true);
    mountView(() => [
      h(CollapsibleRoot, { open: open.value }, () => [
        h(CollapsibleTrigger, null, () => 'Details'),
        h(CollapsibleContent, null, () => h('a', { href: '#r' }, 'Rates')),
      ]),
    ]);
    await nextTick();
    screen.getByText('Rates').focus();
    open.value = false;
    await nextTick();
    expect(document.activeElement).toBe(trigger());
  });

  it('does not move focus when the trigger is disabled, or when focus is on the trigger or elsewhere', async () => {
    const open = ref(true);
    const disabled = ref(true);
    mountView(() => [
      h('button', 'before'),
      h(CollapsibleRoot, { open: open.value, disabled: disabled.value }, () => [
        h(CollapsibleTrigger, null, () => 'Details'),
        h(CollapsibleContent, null, () => h('a', { href: '#r' }, 'Rates')),
      ]),
    ]);
    await nextTick();
    const link = screen.getByText('Rates');
    link.focus();
    open.value = false;
    await nextTick();
    expect(document.activeElement).not.toBe(trigger());
    open.value = true;
    disabled.value = false;
    await nextTick();
    screen.getByRole('button', { name: 'before' }).focus();
    open.value = false;
    await nextTick();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'before' }));
  });

  it('does not move focus when the content opens', async () => {
    mountView(collapsibleView());
    trigger().focus();
    await userEvent.keyboard('{Enter}');
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(trigger());
  });
});

describe('Collapsible several triggers and nested roots', () => {
  it('lets each trigger toggle the one state, and focuses the first trigger outside the content', async () => {
    mountView(() => [
      h(CollapsibleRoot, { defaultOpen: true }, () => [
        h(CollapsibleTrigger, null, () => 'Details'),
        h(CollapsibleContent, null, () => h(CollapsibleTrigger, null, () => 'Close')),
      ]),
    ]);
    await nextTick();
    const close = screen.getByRole('button', { name: 'Close' });
    expect(close.getAttribute('aria-expanded')).toBe('true');
    close.focus();
    close.click();
    await nextTick();
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger());
  });

  it('gives a part to its nearest root', async () => {
    mountView(() => [
      h(CollapsibleRoot, { defaultOpen: true }, () => [
        h(CollapsibleTrigger, null, () => 'Outer'),
        h(CollapsibleContent, null, () =>
          h(CollapsibleRoot, null, () => [
            h(CollapsibleTrigger, null, () => 'Inner'),
            h(CollapsibleContent, null, () => 'x'),
          ]),
        ),
      ]),
    ]);
    await nextTick();
    await userEvent.click(screen.getByRole('button', { name: 'Inner' }));
    expect(screen.getByRole('button', { name: 'Inner' }).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('button', { name: 'Outer' }).getAttribute('aria-expanded')).toBe('true');
    await userEvent.click(screen.getByRole('button', { name: 'Outer' }));
    expect(screen.getByRole('button', { name: 'Outer' }).getAttribute('aria-expanded')).toBe('false');
  });

  it.each([
    ['CollapsibleTrigger', CollapsibleTrigger],
    ['CollapsibleIndicator', CollapsibleIndicator],
    ['CollapsibleContent', CollapsibleContent],
  ])('throws the named error for %s outside a root', (name, part) => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const host = defineComponent({ render: () => h(part) });
    expect(() => mountView(() => h(host))).toThrow(`CocoKits: <${name}> must be used inside <CollapsibleRoot>.`);
  });
});
