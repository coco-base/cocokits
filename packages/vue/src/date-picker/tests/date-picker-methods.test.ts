// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick, ref, type Component, type VNode } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DatePickerRoot, DateRangePickerRoot } from '../index';
import { mountView, must, root, segment, settle, shown, stubTopLayer } from './fixtures';

interface PickerHandle {
  focus(options?: FocusOptions): void;
  reset(): void;
  readonly element: HTMLElement | null;
}

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const roots = [
  ['DatePickerRoot', DatePickerRoot as Component, { defaultValue: '2026-12-05' }, undefined],
  [
    'DateRangePickerRoot',
    DateRangePickerRoot as Component,
    { defaultValue: { start: '2026-12-05', end: '2026-12-12' } },
    'start',
  ],
] as const;

describe.each(roots)('%s methods', (_name, component, value, side) => {
  it('focus() puts the focus on the first editable segment', async () => {
    const handle = ref<PickerHandle | null>(null);
    mountView(() => h(component, { ref: handle, 'aria-label': 'Visit', locale: 'en-US', ...value }));
    await settle();
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    must(handle.value).focus({ preventScroll: true });
    expect(document.activeElement).toBe(segment('month', side));
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true });
  });

  it('element is null before mount and the root element after it', () => {
    const handle = ref<PickerHandle | null>(null);
    const before = vi.fn();
    mountView(() =>
      h(component, {
        ref: handle,
        'aria-label': 'Visit',
        onVnodeBeforeMount: (vnode: VNode) => {
          before(vnode.component?.exposed?.element);
        },
      }),
    );
    expect(before.mock.calls).toEqual([[null]]);
    expect(must(handle.value).element).toBe(root());
  });

  it('reset() clears touched, dirty and submitted, keeps the value shown and emits nothing', async () => {
    const user = userEvent.setup();
    const handle = ref<PickerHandle | null>(null);
    const onValue = vi.fn();
    mountView(() => [
      h(
        'form',
        {
          id: 'form',
          onSubmit: (event: Event) => {
            event.preventDefault();
          },
        },
        [h('button', 'Send')],
      ),
      // A bound value the parent keeps: a segment edit is shown and reported, and the picker is dirty.
      h(component, {
        ref: handle,
        'aria-label': 'Visit',
        locale: 'en-US',
        form: 'form',
        modelValue: value.defaultValue,
        'onUpdate:modelValue': onValue,
      }),
      h('button', 'outside'),
    ]);
    await settle();
    await user.click(segment('month', side));
    await user.keyboard('{ArrowUp}');
    const before = shown();
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await nextTick();
    for (const name of ['data-touched', 'data-dirty', 'data-submitted']) {
      expect(root().hasAttribute(name), name).toBe(true);
    }
    onValue.mockClear();
    must(handle.value).reset();
    await nextTick();
    for (const name of ['data-touched', 'data-dirty', 'data-submitted']) {
      expect(root().hasAttribute(name), name).toBe(false);
    }
    expect(shown()).toEqual(before);
    expect(onValue).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await nextTick();
    expect(root().hasAttribute('data-submitted')).toBe(true);
  });

  it('reset() in the submit handler leaves no data-submitted', async () => {
    const handle = ref<PickerHandle | null>(null);
    const onSubmit = (event: Event): void => {
      event.preventDefault();
      handle.value?.reset();
    };
    mountView(() => h('form', { onSubmit }, [h(component, { ref: handle, 'aria-label': 'Visit', ...value })]));
    await settle();
    for (const submit of ['first', 'second']) {
      document.querySelector('form')?.requestSubmit();
      await nextTick();
      expect(root().hasAttribute('data-submitted'), submit).toBe(false);
    }
  });
});
