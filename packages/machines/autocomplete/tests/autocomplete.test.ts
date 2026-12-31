import { describe, expect, it, vi, type Mock } from 'vitest';
import * as entry from '../index';
import {
  autocompleteAnatomy,
  autocompleteMeta,
  autocompleteValueText,
  createAutocompleteState,
  DEFAULT_AUTOCOMPLETE_LABELS,
  getAutocompleteProps,
  type AutocompleteEvent,
} from '../index';
import { carrot, closed, dataKeys, event, items, opened } from './fixtures';

const sentTypes = (send: Mock<(sent: AutocompleteEvent) => void>): string[] =>
  send.mock.calls.map(([sent]) => sent.type);
const props = (state = closed()) => getAutocompleteProps(state, vi.fn());

describe('entry', () => {
  it('exports the machine, its helpers and no value of the Select', () => {
    expect(Object.keys(entry).sort()).toEqual(
      [
        'autocompleteAnatomy',
        'autocompleteIds',
        'autocompleteKeymap',
        'autocompleteMeta',
        'autocompleteValueText',
        'createAutocompleteState',
        'DEFAULT_AUTOCOMPLETE_LABELS',
        'getAutocompleteProps',
        'transitionAutocomplete',
      ].sort(),
    );
  });

  it('has the clear text "Clear" and a text for null and for a label function', () => {
    expect(DEFAULT_AUTOCOMPLETE_LABELS).toEqual({ clear: 'Clear' });
    expect(autocompleteValueText({}, null)).toBe('');
    expect(autocompleteValueText({}, 3)).toBe('3');
    expect(autocompleteValueText({ itemToStringLabel: (v: number) => `n${v.toString()}` }, 3)).toBe('n3');
  });
});

describe('input (criterion 10)', () => {
  it('is a closed combobox with list autocomplete and no list reference', () => {
    const { input } = props();
    expect(input).toMatchObject({
      class: 'cck-autocomplete__input',
      role: 'combobox',
      'aria-autocomplete': 'list',
      'aria-haspopup': 'listbox',
      'aria-expanded': 'false',
      autocomplete: 'off',
      'data-state': 'closed',
      value: '',
    });
    expect(input['aria-controls']).toBeUndefined();
    expect(input['aria-activedescendant']).toBeUndefined();
    expect(input).not.toHaveProperty('name');
  });

  it('shows the text, points at the list while it is in the document and at the highlighted option', () => {
    const { input, content } = props(opened({ value: 'Cake', highlighted: 'burger' }));
    expect(input.value).toBe('Cake');
    expect(input).toMatchObject({ 'aria-expanded': 'true', 'aria-controls': content.id, 'data-state': 'open' });
    expect(input['aria-activedescendant']).toBe(props(opened()).option(items[2] ?? carrot).id);
  });

  it('keeps aria-controls during an exit animation and drops the highlight of a hidden option', () => {
    expect(props(closed({ mounted: true })).input['aria-controls']).toBeDefined();
    expect(props(opened({ highlighted: 'cake', query: 'bu' })).input['aria-activedescendant']).toBeUndefined();
  });

  it('is not expanded while the open list has no visible option and no empty part', () => {
    const none = props(opened({ query: 'qq' }));
    expect(none.input['aria-expanded']).toBe('false');
    expect(none.content.hidden).toBe(true);
    expect(none.content['data-empty']).toBe('');
    const withEmpty = props(opened({ query: 'qq', hasEmpty: true }));
    expect(withEmpty.input['aria-expanded']).toBe('true');
    expect(withEmpty.content.hidden).toBeUndefined();
    // An empty list stays hidden while it goes away.
    expect(props(closed({ mounted: true, query: 'qq' })).content.hidden).toBe(true);
    expect(withEmpty.content['data-empty']).toBe('');
    expect(withEmpty.empty).toMatchObject({ role: 'status', class: 'cck-autocomplete__empty' });
  });

  it('renders the facts as data attributes and native states, the meta ones only', () => {
    const { input } = props(closed({ disabled: true, readOnly: true, required: true, invalid: true, multiple: true }));
    expect(dataKeys(input)).toEqual([...autocompleteMeta.dataAttrs.input].sort());
    expect(input).toMatchObject({ disabled: true, readOnly: true, 'aria-required': 'true' });
    expect(dataKeys(props().input)).toEqual(['data-state']);
  });

  it('names the input and describes it with the author ids first, then the field', () => {
    const state = closed({ labelledBy: 'lab', ariaLabel: 'Fruit', ariaDescribedBy: 'mine' });
    const parts = getAutocompleteProps(state, vi.fn(), {
      ids: { control: 'c1', hints: ['h1'], errors: ['e1'] } as never,
    });
    expect(parts.input).toMatchObject({
      id: 'c1',
      'aria-labelledby': 'lab',
      'aria-label': 'Fruit',
      'aria-describedby': 'mine h1 e1',
    });
  });

  it('is invalid for the reader only after the field was touched', () => {
    expect(props(closed({ invalid: true })).input['aria-invalid']).toBeUndefined();
    expect(props(closed({ invalid: true, touched: true })).input['aria-invalid']).toBe('true');
  });

  it('counts a blocked submit as invalid and adds the validation message to the description', () => {
    const { input, validationMessage } = props(closed({ blockedSubmit: true, ariaDescribedBy: 'mine' }));
    expect(input['aria-invalid']).toBe('true');
    expect(input['aria-describedby']).toBe(`mine ${validationMessage.id}`);
  });

  it('sends the text, the press and the blur only while it reacts', () => {
    const send = vi.fn<(sent: AutocompleteEvent) => void>();
    const { input } = getAutocompleteProps(closed(), send);
    input.onInput(Object.defineProperty(new Event('input'), 'target', { value: { value: 'ca' } }));
    input.onClick(event);
    expect(sentTypes(send)).toEqual(['INPUT.CHANGE', 'INPUT.PRESS']);
    expect(send.mock.calls[0]?.[0]).toMatchObject({ value: 'ca' });
    const off = vi.fn();
    getAutocompleteProps(closed({ readOnly: true }), off).input.onClick(event);
    expect(off).not.toHaveBeenCalled();
  });

  it('dismisses on blur only while open and when focus does not move into the list', () => {
    const blur = (related: unknown, windowLostFocus = false): FocusEvent => {
      // In a shadow root the page sees the host as its active element, so the root of the input is asked.
      const root: { activeElement: unknown } = { activeElement: null };
      const target = { ownerDocument: { activeElement: 'host' }, getRootNode: () => root };
      if (windowLostFocus) root.activeElement = target;
      return { target, relatedTarget: related } as unknown as FocusEvent;
    };
    const send = vi.fn();
    const state = opened();
    const { input, content } = getAutocompleteProps(state, send);
    input.onBlur(blur(null));
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ type: 'LIST.DISMISS', reason: 'blur' }));
    send.mockClear();
    input.onBlur(blur({ id: 'inner', parentElement: { id: content.id } }));
    input.onBlur(blur(null, true));
    expect(send).not.toHaveBeenCalled();
    getAutocompleteProps(closed(), send).input.onBlur(blur(null));
    expect(send).not.toHaveBeenCalled();
  });
});

describe('content', () => {
  it('is a listbox with the declared data attributes and its default side and align', () => {
    const { content } = props(opened());
    expect(content).toMatchObject({
      role: 'listbox',
      class: 'cck-autocomplete__content',
      'data-side': 'bottom',
      'data-align': 'start',
    });
    expect(dataKeys(content)).toEqual(
      [...autocompleteMeta.dataAttrs.content].filter((n) => n !== 'data-multiple' && n !== 'data-empty').sort(),
    );
    expect(content['data-side']).toBe(autocompleteMeta.dataAttrDetails?.['data-side']?.default);
    expect(content['data-align']).toBe(autocompleteMeta.dataAttrDetails?.['data-align']?.default);
    expect(props(opened({ side: 'top', align: 'end', multiple: true })).content).toMatchObject({
      'data-side': 'top',
      'data-align': 'end',
      'data-multiple': '',
      'aria-multiselectable': 'true',
    });
  });

  it('is named by the Form field label, the input naming or the list naming of the author', () => {
    const field = { ids: { label: 'field-label' } as never };
    const named = (over: object, ctx?: typeof field) => getAutocompleteProps(opened(over), vi.fn(), ctx).content;
    expect(named({}, field)['aria-labelledby']).toBe('field-label');
    expect(named({ ariaLabel: 'Fruit' }, field)).toMatchObject({ 'aria-label': 'Fruit' });
    expect(named({ ariaLabel: 'Fruit' }, field)['aria-labelledby']).toBeUndefined();
    expect(named({ labelledBy: 'lab' })['aria-labelledby']).toBe('lab');
    expect(named({ ariaLabel: 'Fruit', listAriaLabel: 'Fruits' })).toMatchObject({ 'aria-label': 'Fruits' });
    expect(named({ listLabelledBy: 'l2', labelledBy: 'lab' }, field)['aria-labelledby']).toBe('l2');
    expect(named({ ariaLabel: '', labelledBy: '' }, field)['aria-labelledby']).toBe('field-label');
    expect(named({ ariaLabel: 'Fruit', listAriaLabel: '', listLabelledBy: '' })['aria-label']).toBe('Fruit');
  });

  it('keeps a press in the list from moving the focus', () => {
    const prevented = new Event('mousedown', { cancelable: true });
    props(opened()).content.onMouseDown(prevented);
    expect(prevented.defaultPrevented).toBe(true);
  });
});

describe('options', () => {
  it('uses the Select option props with the autocomplete classes', () => {
    const parts = props(opened({ value: 'Cake', highlighted: 'burger' }));
    const [cake, pizza, burger] = items.map((item) => parts.option(item));
    expect(cake).toMatchObject({
      class: 'cck-autocomplete__option',
      role: 'option',
      'aria-selected': 'true',
      'data-selected': '',
    });
    expect(burger).toMatchObject({ 'data-highlighted': '' });
    expect(pizza).toMatchObject({ 'aria-disabled': 'true', 'data-disabled': '' });
    expect(dataKeys(cake ?? {})).toEqual(['data-selected']);
  });

  it('sends the option events with the autocomplete send', () => {
    const send = vi.fn<(sent: AutocompleteEvent) => void>();
    const option = getAutocompleteProps(opened(), send).option(carrot);
    option.onClick(event);
    option.onPointerMove(event);
    expect(sentTypes(send)).toEqual(['OPTION.CLICK', 'OPTION.POINTER_MOVE']);
  });

  it('hides a group while none of its options is visible and names it by its label', () => {
    const parts = props(opened({ query: 'qq' }));
    const group = parts.optionGroup({ key: 'g', itemKeys: ['cake', 'carrot'] });
    expect(group).toMatchObject({ role: 'group', class: 'cck-autocomplete__option-group', hidden: true });
    expect(group['aria-labelledby']).toBe(parts.optionGroupLabel({ key: 'g' }).id);
    expect(props(opened()).optionGroup({ key: 'g', itemKeys: ['cake'] }).hidden).toBeUndefined();
    expect(
      props(opened({ filter: false, query: 'qq' })).optionGroup({ key: 'g', itemKeys: ['cake'] }).hidden,
    ).toBeUndefined();
  });

  it('describes an option by its description part', () => {
    const parts = props(opened());
    const item = { key: 'd', value: 'D', hasDescription: true };
    expect(parts.option(item)['aria-describedby']).toBe(parts.optionDescription(item).id);
  });

  it('has the decorative and plain parts with their classes', () => {
    const parts = props();
    expect(parts.separator).toEqual({ class: 'cck-autocomplete__separator', 'aria-hidden': 'true' });
    expect(parts.optionIndicator).toMatchObject({ class: 'cck-autocomplete__option-indicator', 'aria-hidden': 'true' });
    expect(parts.optionLeading).toMatchObject({ class: 'cck-autocomplete__option-leading', 'aria-hidden': 'true' });
    expect(parts.optionContent).toEqual({ class: 'cck-autocomplete__option-content' });
    expect(parts.optionGroupLabel({ key: 'g' }).class).toBe('cck-autocomplete__option-group-label');
  });
});

describe('clear (criterion 13)', () => {
  it('is a hidden native button while there is no value and no text', () => {
    const { clear } = props();
    expect(clear).toMatchObject({
      type: 'button',
      tabIndex: -1,
      'aria-label': 'Clear',
      class: 'cck-autocomplete__clear',
      hidden: true,
    });
  });

  it('shows with a value, with a text or with several values', () => {
    expect(props(closed({ value: 'Cake' })).clear.hidden).toBeUndefined();
    expect(props(closed({ inputValue: 'ca' })).clear.hidden).toBeUndefined();
    expect(props(closed({ multiple: true, value: ['Cake'] })).clear.hidden).toBeUndefined();
    expect(props(closed({ multiple: true, value: [] })).clear.hidden).toBe(true);
  });

  it('takes its name from the labels and sends the click, keeping focus where it is', () => {
    const send = vi.fn();
    const { clear } = getAutocompleteProps(closed({ value: 'Cake', labels: { clear: 'Leeren' } }), send);
    expect(clear['aria-label']).toBe('Leeren');
    clear.onClick(event);
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ type: 'CLEAR.CLICK' }));
    const down = new Event('mousedown', { cancelable: true });
    clear.onMouseDown(down);
    expect(down.defaultPrevented).toBe(true);
  });

  it('is marked disabled and sends nothing while the input is disabled or read-only', () => {
    for (const over of [{ disabled: true }, { readOnly: true }]) {
      const send = vi.fn();
      const { clear } = getAutocompleteProps(closed({ value: 'Cake', ...over }), send);
      expect(clear['data-disabled']).toBe('');
      clear.onClick(event);
      expect(send).not.toHaveBeenCalled();
    }
    expect(props(closed({ value: 'Cake' })).clear['data-disabled']).toBeUndefined();
  });
});

describe('form (criterion 11)', () => {
  it('carries one hidden value, empty when there is none, with the name and the facts', () => {
    expect(props(closed({ name: 'fruit', value: 'Cake', required: true })).formInput).toEqual({
      name: 'fruit',
      disabled: undefined,
      required: true,
      values: ['Cake'],
    });
    expect(props(closed({ name: 'fruit' })).formInput.values).toEqual(['']);
  });

  it('carries one value per picked value with multiple, none when empty, by itemToStringValue', () => {
    const state = createAutocompleteState<number>({
      id: 'n',
      open: false,
      items: [],
      multiple: true,
      value: [1, 2],
      itemToStringValue: (v) => `id-${v.toString()}`,
    });
    expect(getAutocompleteProps(state, vi.fn()).formInput.values).toEqual(['id-1', 'id-2']);
    expect(props(closed({ multiple: true, value: [] })).formInput.values).toEqual([]);
  });

  it('reports the field a value or a text as filled, and the effective id', () => {
    expect(props(closed({ id: 'x' })).control.filled).toBe(false);
    expect(props(closed({ value: 'Cake' })).control.filled).toBe(true);
    expect(props(closed({ inputValue: 'c' })).control.filled).toBe(true);
  });

  it('never renders a name on the visible input, whatever the author set', () => {
    expect(props(closed({ name: 'fruit' })).input).not.toHaveProperty('name');
  });
});

describe('meta and anatomy', () => {
  it('has the block, the parts and their classes', () => {
    expect(autocompleteAnatomy.block).toBe('autocomplete');
    expect(Object.keys(autocompleteAnatomy.parts)).toEqual(Object.keys(autocompleteMeta.roles));
    expect(autocompleteAnatomy.classes.optionGroupLabel).toBe('cck-autocomplete__option-group-label');
  });

  it('lists the expected roles', () => {
    expect(autocompleteMeta.apg).toContain('combobox-autocomplete-list');
    expect(autocompleteMeta.roles).toMatchObject({
      root: null,
      input: 'combobox',
      content: 'listbox',
      option: 'option',
      optionGroup: 'group',
      separator: 'none',
      empty: 'status',
    });
  });

  it('declares the attribute every part renders, and no root element', () => {
    const parts = props(opened());
    expect(dataKeys(parts.option(items[0] ?? carrot))).toEqual([]);
    expect(autocompleteMeta.defaultElements).not.toHaveProperty('root');
    expect(autocompleteMeta.dataAttrs.root).toEqual([]);
  });
});

describe('createAutocompleteState', () => {
  it('is the state the props read', () => {
    const state = createAutocompleteState({ id: 'z', open: false, items: [], value: 'a' });
    expect(state.inputValue).toBe('a');
  });
});
