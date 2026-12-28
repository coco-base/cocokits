// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/vue';
import { h, ref, type Component, type VNode } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DatePickerRoot, DateRangePickerRoot } from '../src/index';

afterEach(() => {
  cleanup();
});

const cases: readonly (readonly [name: string, root: Component])[] = [
  ['DatePickerRoot', DatePickerRoot],
  ['DateRangePickerRoot', DateRangePickerRoot],
];

describe('the element of the themed pickers', () => {
  it.each(cases)('%s: element is null before mount and the root element after it', (_name, root) => {
    const handle = ref<{ readonly element: HTMLElement | null } | null>(null);
    const before = vi.fn();
    render(() =>
      h(root, {
        ref: handle,
        ariaLabel: 'Visit',
        onVnodeBeforeMount: (vnode: VNode) => {
          before(vnode.component?.exposed?.element);
        },
      }),
    );
    expect(before.mock.calls).toEqual([[null]]);
    const element = document.querySelector('.cck-date-picker');
    expect(element).not.toBeNull();
    expect(handle.value?.element).toBe(element);
  });
});
