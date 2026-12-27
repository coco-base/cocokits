// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/vue';
import { defineComponent, h, nextTick, ref, type PropType, type VNode } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { provideConfig } from '@cocokits/vue-core';
import { Chip, provideChipConfig } from '../../chip';
import { mountView } from '../../internal/tests/mount-helpers';
import { ChipList, provideChipListConfig, type ChipListEntry } from '../index';
import { box, chipTexts, field, nextTask } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

/** A list the parent binds; `listProps` go on the list and `changes` collects every emitted value. */
const Controlled = defineComponent({
  props: {
    listProps: { type: Object as PropType<Record<string, unknown>>, default: () => ({}) },
    initial: { type: Array as PropType<string[]>, default: () => [] },
    changes: { type: Array as PropType<string[][]>, default: () => [] },
  },
  setup(props) {
    const values = ref([...props.initial]);
    return () =>
      h(ChipList, {
        'aria-label': 'Tags',
        name: 't',
        ...props.listProps,
        modelValue: values.value,
        'onUpdate:modelValue': (next: ChipListEntry[]) => {
          const texts = next.map((entry) => (typeof entry === 'string' ? entry : entry.value));
          props.changes.push(texts);
          values.value = texts;
        },
      });
  },
});

/** The mounted list as a vnode. */
const controlled = (listProps: Record<string, unknown> = {}, initial: string[] = [], changes: string[][] = []): VNode =>
  h(Controlled, { listProps, initial, changes });

/** Sets the text of the box and fires the `input` event a browser fires. */
async function inputEvent(text: string, init: InputEventInit): Promise<void> {
  box().value = text;
  box().dispatchEvent(new InputEvent('input', { bubbles: true, ...init }));
  await nextTick();
}

/** A paste event with clipboard text; tells whether the browser would still paste. */
async function paste(text: string): Promise<boolean> {
  const event = new Event('paste', { bubbles: true, cancelable: true });
  Object.defineProperty(event, 'clipboardData', { value: { getData: () => text } });
  const notPrevented = box().dispatchEvent(event);
  await nextTick();
  return notPrevented;
}

describe('ChipList delimiter', () => {
  it('adds the text before a typed delimiter and keeps the text after the last one', async () => {
    const user = userEvent.setup();
    const changes: string[][] = [];
    mountView(() => controlled({ delimiter: ',' }, [], changes));
    await user.type(box(), 'a,b,c');
    expect(chipTexts()).toEqual(['a', 'b']);
    expect(box().value).toBe('c');
    expect(changes).toHaveLength(2);
  });

  it('adds both pieces of one event, clears a duplicate, and trims', async () => {
    mountView(() => controlled({ delimiter: ',' }, ['a']));
    await inputEvent(' a , b ,', { inputType: 'insertText', data: ',' });
    expect(chipTexts()).toEqual(['a', 'b']);
    expect(box().value).toBe('');
  });

  it('clears the box for a duplicate that changes nothing', async () => {
    mountView(() => controlled({ delimiter: ',' }, ['a']));
    await inputEvent('a,', { inputType: 'insertText', data: ',' });
    expect(box().value).toBe('');
    expect(chipTexts()).toEqual(['a']);
  });

  it.each(['insertFromPaste', 'insertFromDrop', 'deleteContentBackward', 'historyUndo'])(
    'never splits for %s',
    async (type) => {
      mountView(() => controlled({ delimiter: ',' }));
      await inputEvent('a,b,', { inputType: type, data: type === 'insertFromPaste' ? 'a,b,' : null });
      expect(chipTexts()).toEqual([]);
      expect(box().value).toBe('a,b,');
    },
  );

  it('never splits inside a composition', async () => {
    mountView(() => controlled({ delimiter: ',' }));
    await inputEvent('a,', { inputType: 'insertText', data: ',', isComposing: true });
    expect(chipTexts()).toEqual([]);
  });

  it('does nothing without a delimiter, and for an empty string', async () => {
    mountView(() => controlled({ delimiter: '' }));
    await inputEvent('a,', { inputType: 'insertText', data: ',' });
    expect(chipTexts()).toEqual([]);
  });

  it('splits twice with the same RegExp that has the g flag', async () => {
    mountView(() => controlled({ delimiter: /[,;]/g }));
    await inputEvent('a,', { inputType: 'insertText', data: ',' });
    await inputEvent('b;', { inputType: 'insertText', data: ';' });
    expect(chipTexts()).toEqual(['a', 'b']);
  });
});

describe('ChipList addOnPaste', () => {
  it('splits the pasted text by the delimiter, takes line breaks out, and reports one change', async () => {
    const changes: string[][] = [];
    mountView(() => controlled({ delimiter: ',', addOnPaste: true }, [], changes));
    expect(await paste('a, b,,a\nc')).toBe(false);
    expect(chipTexts()).toEqual(['a', 'b', 'ac']);
    expect(changes).toHaveLength(1);
  });

  it('adds one chip without a delimiter and keeps the text already in the box', async () => {
    const user = userEvent.setup();
    mountView(() => controlled({ addOnPaste: true }));
    await user.type(box(), 'draft');
    await paste('x,y');
    expect(chipTexts()).toEqual(['x,y']);
    expect(box().value).toBe('draft');
  });

  it('adds until max, and leaves a full list to the browser', async () => {
    const changes: string[][] = [];
    mountView(() => controlled({ delimiter: ',', addOnPaste: true, max: 2 }, ['a'], changes));
    await paste('b,c,d');
    expect(chipTexts()).toEqual(['a', 'b']);
    expect(changes).toHaveLength(1);
    expect(await paste('e')).toBe(true);
    expect(changes).toHaveLength(1);
  });

  it('reports nothing when no piece is new', async () => {
    const changes: string[][] = [];
    mountView(() => controlled({ delimiter: ',', addOnPaste: true }, ['a'], changes));
    await paste('a,,');
    expect(changes).toHaveLength(0);
  });

  it('leaves a paste to the browser without addOnPaste, with a delimiter too', async () => {
    mountView(() => controlled({ delimiter: ',' }));
    expect(await paste('a,b')).toBe(true);
    expect(chipTexts()).toEqual([]);
  });
});

describe('ChipList max', () => {
  it('adds nothing on a full list, keeps the text, and does not submit on Enter', async () => {
    const user = userEvent.setup();
    const submit = vi.fn((event: Event) => {
      event.preventDefault();
    });
    mountView(() => h('form', { onSubmit: submit }, [controlled({ max: 1, addOnBlur: true, delimiter: ',' }, ['a'])]));
    await user.type(box(), 'b');
    await user.keyboard('{Enter}');
    expect(submit).not.toHaveBeenCalled();
    expect(chipTexts()).toEqual(['a']);
    expect(box().value).toBe('b');
    await user.type(box(), ',');
    expect(box().value).toBe('b,');
    await user.tab();
    expect(chipTexts()).toEqual(['a']);
    expect(box().value).toBe('b,');
  });

  it('shows a value above max from code, and removing a chip makes room', async () => {
    const user = userEvent.setup();
    mountView(() => controlled({ max: 1 }, ['a', 'b']));
    expect(chipTexts()).toEqual(['a', 'b']);
    await user.click(screen.getByRole('button', { name: 'Remove a' }));
    await user.type(box(), 'c{Enter}');
    expect(chipTexts()).toEqual(['b']);
    expect(box().value).toBe('c');
    await user.click(screen.getByRole('button', { name: 'Remove b' }));
    await user.type(box(), '{Enter}');
    expect(chipTexts()).toEqual(['c']);
  });
});

describe('ChipList form attribute', () => {
  it.each([
    ['inside its form, no form prop', () => h('form', { id: 'a' }, [controlled({ name: 't' }, ['x'])]), null],
    ['outside, with form', () => h('div', [h('form', { id: 'a' }), controlled({ name: 't', form: 'a' }, ['x'])]), 'a'],
    [
      'inside form A, with the form of B',
      () => h('div', [h('form', { id: 'b' }), h('form', { id: 'a' }, [controlled({ name: 't', form: 'b' }, ['x'])])]),
      'b',
    ],
  ])('puts the attribute on the text box: %s', (_name, ui, form) => {
    mountView(ui);
    expect(box().getAttribute('form')).toBe(form);
  });

  it('follows the reset of the named form, and adds no entry to FormData', async () => {
    const user = userEvent.setup();
    mountView(() =>
      h('div', [h('form', { id: 'a', 'data-testid': 'form' }), controlled({ name: 't', form: 'a' }, ['x'])]),
    );
    await user.type(box(), 'y{Enter}');
    expect(chipTexts()).toEqual(['x', 'y']);
    const form = screen.getByTestId<HTMLFormElement>('form');
    expect([...new FormData(form).keys()]).toEqual(['t', 't']);
    form.reset();
    await waitFor(() => {
      expect(chipTexts()).toEqual(['x']);
    });
  });

  it('sets data-submitted when the named form is submitted', async () => {
    mountView(() =>
      h('div', [
        h('form', {
          id: 'a',
          'data-testid': 'form',
          onSubmit: (event: Event) => {
            event.preventDefault();
          },
        }),
        controlled({ name: 't', form: 'a' }),
      ]),
    );
    await fireEvent.submit(screen.getByTestId('form'));
    await nextTick();
    expect(document.querySelector('.cck-chip-list')?.hasAttribute('data-submitted')).toBe(true);
  });
});

/** Provides the configs the way an app does, around the list. */
const Provide = defineComponent({
  props: { chipList: Object as PropType<Record<string, unknown>>, chip: Object as PropType<Record<string, unknown>> },
  setup(props, { slots }) {
    provideChipListConfig(() => props.chipList ?? {});
    provideChipConfig(() => props.chip ?? {});
    return () => slots.default?.();
  },
});

describe('ChipList config', () => {
  const type = async (): Promise<void> => {
    await userEvent.setup().type(box(), 'a,b');
  };

  it.each([
    ['the default', () => controlled(), []],
    [
      'the nearest provider over the outer one',
      () =>
        h(Provide, { chipList: { delimiter: ';' } }, () =>
          h(Provide, { chipList: { delimiter: ',' } }, () => controlled()),
        ),
      ['a'],
    ],
    [
      'the prop over the provider',
      () => h(Provide, { chipList: { delimiter: ';' } }, () => controlled({ delimiter: ',' })),
      ['a'],
    ],
    ['a provider', () => h(Provide, { chipList: { delimiter: ';' } }, () => controlled()), []],
  ])('reads delimiter from %s', async (_name, ui, texts) => {
    mountView(ui);
    await type();
    expect(chipTexts()).toEqual(texts);
  });

  it('reads the app-wide chipList key, and a provider wins over it', async () => {
    const App = defineComponent({
      setup() {
        provideConfig({ chipList: { delimiter: ',' } });
        return () => controlled();
      },
    });
    mountView(() => h(App));
    await type();
    expect(chipTexts()).toEqual(['a']);
  });

  it('reads addOnPaste, max and addOnBlur from the config', async () => {
    const user = userEvent.setup();
    mountView(() =>
      h(Provide, { chipList: { delimiter: ',', addOnPaste: true, addOnBlur: true, max: 2 } }, () => controlled()),
    );
    await paste('a,b,c');
    expect(chipTexts()).toEqual(['a', 'b']);
    await user.click(box());
    await user.keyboard('z');
    await user.tab();
    expect(chipTexts()).toEqual(['a', 'b']);
  });

  it('names the remove button from the Chip config, also for the chips the list draws', () => {
    mountView(() => h(Provide, { chip: { labels: { remove: 'Entfernen' } } }, () => controlled({}, ['a'])));
    expect(screen.getByRole('button', { name: 'Entfernen a' })).toBeDefined();
  });

  it('lets the instance labels win, and the app-wide key come last', () => {
    const App = defineComponent({
      setup() {
        provideConfig({ chip: { labels: { remove: 'Weg' } } });
        return () => [
          h(Chip, { removable: true, labels: { remove: 'Delete' } }, () => 'a'),
          h(Chip, { removable: true }, () => 'b'),
        ];
      },
    });
    mountView(() => h(App));
    expect(screen.getByRole('button', { name: 'Delete a' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Weg b' })).toBeDefined();
  });
});

describe('ChipList addOnBlur of a list that is locked while it has the focus', () => {
  it.each([
    { source: 'its own disabled', lock: 'disabled', added: true },
    { source: 'a disabled FormField', lock: 'field-disabled', added: true },
    { source: 'a disabled fieldset', lock: 'fieldset', added: true },
    { source: 'its own readonly', lock: 'readonly', added: false },
    { source: 'a read-only FormField', lock: 'field-readonly', added: false },
  ])('$source: adds the text once: $added', async ({ lock, added }) => {
    const locked = ref('');
    const onUpdate = vi.fn();
    mountView(() =>
      h('fieldset', { disabled: locked.value === 'fieldset' }, [
        h('legend', null, h('button', { type: 'button' }, 'after')),
        field(
          { disabled: locked.value === 'field-disabled', readonly: locked.value === 'field-readonly' },
          {
            addOnBlur: true,
            defaultValue: ['a'],
            disabled: locked.value === 'disabled',
            readonly: locked.value === 'readonly',
            'onUpdate:modelValue': onUpdate,
          },
        ),
      ]),
    );
    await userEvent.setup().type(box(), 'bb');
    locked.value = lock;
    // The list hears of its fieldset from a mutation observer.
    await nextTask();
    // jsdom ignores `blur()` on a disabled element, so the focus goes to a button.
    screen.getByText('after').focus();
    await nextTick();
    expect(chipTexts()).toEqual(added ? ['a', 'bb'] : ['a']);
    expect(box().value).toBe(added ? '' : 'bb');
    expect(onUpdate).toHaveBeenCalledTimes(added ? 1 : 0);
  });
});
