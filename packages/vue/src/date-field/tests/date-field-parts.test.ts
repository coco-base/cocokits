// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import { DateFieldInput, DateFieldRoot } from '../index';
import { day, group, segment, segments } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('DateField parts', () => {
  it('renders the default slot with the inputs, and `as` on the root', () => {
    mountView(() =>
      h(
        DateFieldRoot,
        { 'aria-label': 'Day', locale: 'en-US', as: 'section', defaultValue: '2026-12-05', 'data-testid': 'root' },
        {
          default: ({ segments: items }: { segments: { part: 'year'; value: string; id: string }[] }) =>
            items.map((item) =>
              h(
                DateFieldInput,
                { key: item.id, part: item.part, segmentId: item.id, class: 'mine', 'data-extra': item.part },
                () => item.value,
              ),
            ),
        },
      ),
    );
    const root = screen.getByTestId('root');
    expect(root.tagName).toBe('SECTION');
    expect(root.getAttribute('role')).toBe('group');
    expect(root.querySelectorAll('.mine.cck-date-field__segment')).toHaveLength(5);
    expect(root.querySelector('[data-extra="year"]')?.textContent).toBe('2026');
    expect([...root.children].map((child) => child.id)).toContain(`${root.id}-literal-2`);
  });

  it('always renders a span for an input: it takes no `as`', () => {
    mountView(() => h(DateFieldRoot, { 'aria-label': 'Day', locale: 'en-US', defaultValue: '2026-12-05' }));
    const tags = [...group().children].map((child) => child.tagName);
    expect(tags.filter((tag) => tag !== 'INPUT')).toEqual(Array<string>(5).fill('SPAN'));
  });

  it('renders nothing for an input of a unit the field does not show', () => {
    mountView(() =>
      h(DateFieldRoot, { 'aria-label': 'Day' }, () => [
        h(DateFieldInput, { part: 'hour' }),
        h(DateFieldInput, { part: 'year' }),
      ]),
    );
    expect(segments()).toHaveLength(1);
  });

  it('throws a named error for an input outside a root', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(() => mountView(() => h(DateFieldInput, { part: 'year' }))).toThrow(
      'DateFieldInput must be used inside its field root.',
    );
  });

  it('exposes focus(), reset() and the root element', async () => {
    const field = ref<{ focus: () => void; reset: () => void; element: Element | null } | null>(null);
    mountView(() => day({ ref: field }));
    await nextTick();
    expect(field.value?.element).toBe(group());
    field.value?.focus();
    expect(document.activeElement).toBe(segment('month'));
    expect(typeof field.value?.reset).toBe('function');
  });

  it('sets the native hidden attribute on the root', () => {
    mountView(() => day({ hidden: true }));
    expect(group().hidden).toBe(true);
  });
});
