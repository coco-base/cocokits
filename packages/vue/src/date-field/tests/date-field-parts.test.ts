// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import { DateFieldInput, DateFieldRoot, type FieldSegment } from '../index';
import { day, group, segment } from './fixtures';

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
          default: ({ segments: items }: { segments: readonly FieldSegment[] }) =>
            items.map((item) =>
              h(
                DateFieldInput,
                { key: item.id, segment: item, class: 'mine', 'data-extra': item.type },
                () => item.text,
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

  it('renders the text and the id of each of two literals through the slot', () => {
    mountView(() =>
      h(
        DateFieldRoot,
        { 'aria-label': 'Day', locale: 'en-US', defaultValue: '2026-12-05' },
        {
          default: ({ segments: items }: { segments: readonly FieldSegment[] }) =>
            items
              .filter((item) => item.type === 'literal')
              .map((item, index) =>
                h(DateFieldInput, { key: item.id, segment: { ...item, text: `<${String(index)}>` } }),
              ),
        },
      ),
    );
    const literals = [...group().querySelectorAll('[data-type="literal"]')];
    expect(literals.map((element) => element.textContent)).toEqual(['<0>', '<1>']);
    expect(literals.map((element) => element.id)).toEqual([`${group().id}-literal-1`, `${group().id}-literal-2`]);
  });

  it('renders its own segments when a wrapper forwards an empty slot', () => {
    mountView(() => h(DateFieldRoot, { 'aria-label': 'Day', locale: 'en-US' }, { default: () => [] }));
    expect(group().querySelectorAll('.cck-date-field__segment')).toHaveLength(5);
  });

  it('always renders a span for an input: it takes no `as`', () => {
    mountView(() => h(DateFieldRoot, { 'aria-label': 'Day', locale: 'en-US', defaultValue: '2026-12-05' }));
    const tags = [...group().children].map((child) => child.tagName);
    expect(tags.filter((tag) => tag !== 'INPUT')).toEqual(Array<string>(5).fill('SPAN'));
  });

  it('throws a named error for an input outside a root', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(() =>
      mountView(() =>
        h(DateFieldInput, { segment: { id: 'y', type: 'year', text: '1', isPlaceholder: false, isEditable: true } }),
      ),
    ).toThrow('DateFieldInput must be used inside its field root.');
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
