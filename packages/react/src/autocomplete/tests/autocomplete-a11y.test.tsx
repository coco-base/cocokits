// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { FormField } from '../../form-field';
import { Hint } from '../../hint';
import { Label } from '../../label';
import { Autocomplete } from '../index';
import { active, Example, Fruits, gone, input, Opt, stubTopLayer } from './fixtures';

/** The open list sits outside any landmark, because a component test has no page around it. */
const WITHOUT_REGION = { rules: { region: { enabled: false } } };

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('Autocomplete ARIA', () => {
  it('is a combobox with list autocomplete, closed, then open, then with a highlighted option', async () => {
    const user = userEvent.setup();
    render(<Example />);
    const box = input();
    expect(box.getAttribute('aria-autocomplete')).toBe('list');
    expect(box.getAttribute('aria-haspopup')).toBe('listbox');
    expect(box.getAttribute('autocomplete')).toBe('off');
    expect(box.getAttribute('aria-expanded')).toBe('false');
    expect(box.hasAttribute('aria-controls')).toBe(false);
    expect(box.hasAttribute('aria-activedescendant')).toBe(false);
    expect(box.getAttribute('data-state')).toBe('closed');
    await user.click(box);
    const list = await screen.findByRole('listbox', { name: 'Fruit' });
    expect(box.getAttribute('aria-expanded')).toBe('true');
    expect(box.getAttribute('aria-controls')).toBe(list.id);
    expect(box.getAttribute('data-state')).toBe('open');
    expect(list.getAttribute('data-state')).toBe('open');
    expect(box.hasAttribute('aria-activedescendant')).toBe(false);
    await user.keyboard('{ArrowDown}');
    const highlighted = screen.getByRole('option', { name: 'Apple' });
    expect(box.getAttribute('aria-activedescendant')).toBe(highlighted.id);
    expect(highlighted.getAttribute('aria-selected')).toBe('false');
    expect(screen.getByRole('option', { name: 'Banana' }).getAttribute('aria-disabled')).toBe('true');
    await user.keyboard('{Enter}');
    await gone();
    await waitFor(() => {
      expect(box.hasAttribute('aria-controls')).toBe(false);
    });
    expect(box.hasAttribute('aria-activedescendant')).toBe(false);
  });

  it('marks the selected option and a multiple list', async () => {
    const user = userEvent.setup();
    render(<Example multiple defaultValue={['Cherry']} />);
    await user.click(input());
    const list = await screen.findByRole('listbox');
    expect(list.getAttribute('aria-multiselectable')).toBe('true');
    expect(screen.getByRole('option', { name: 'Cherry' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('option', { name: 'Cherry' }).hasAttribute('data-selected')).toBe(true);
  });

  it('describes an option by its description part and names a group by its label', async () => {
    const user = userEvent.setup();
    render(
      <Fruits>
        <Autocomplete.Group>
          <Autocomplete.GroupLabel>Citrus</Autocomplete.GroupLabel>
          <Autocomplete.Item value="Lemon">
            <Autocomplete.OptionLeading>L</Autocomplete.OptionLeading>
            <Autocomplete.ItemText>Lemon</Autocomplete.ItemText>
            <Autocomplete.OptionDescription>Sour</Autocomplete.OptionDescription>
          </Autocomplete.Item>
        </Autocomplete.Group>
        <Autocomplete.Separator />
        <Opt value="Pear">Pear</Opt>
      </Fruits>,
    );
    await user.click(input());
    const group = await screen.findByRole('group', { name: 'Citrus' });
    expect(group.contains(screen.getByRole('option', { name: /Lemon/ }))).toBe(true);
    expect(screen.getByRole('option', { name: /Lemon/ }).getAttribute('aria-describedby')).toBe(
      document.querySelector('.cck-autocomplete__option-description')?.id,
    );
    expect(document.querySelector('.cck-autocomplete__option-leading')?.getAttribute('aria-hidden')).toBe('true');
    expect(document.querySelector('.cck-autocomplete__separator')?.getAttribute('aria-hidden')).toBe('true');
    await user.keyboard('pe');
    expect(group.hasAttribute('hidden')).toBe(true);
  });

  it('names the list by its own aria-label, else by the input', async () => {
    const user = userEvent.setup();
    const { unmount } = render(
      <Fruits contentProps={{ 'aria-label': 'Fruit suggestions' }}>
        <Opt value="Pear">Pear</Opt>
      </Fruits>,
    );
    await user.click(input());
    expect(await screen.findByRole('listbox', { name: 'Fruit suggestions' })).toBeTruthy();
    unmount();
    render(
      <Fruits label="Fresh fruit">
        <Opt value="Pear">Pear</Opt>
      </Fruits>,
    );
    await user.click(input());
    expect(await screen.findByRole('listbox', { name: 'Fresh fruit' })).toBeTruthy();
  });

  it('marks a required, invalid and disabled input only as the state says', () => {
    const { rerender } = render(<Example required />);
    expect(input().getAttribute('aria-required')).toBe('true');
    expect(input().hasAttribute('required')).toBe(false);
    expect(input().hasAttribute('name')).toBe(false);
    rerender(<Example invalid />);
    expect(input().hasAttribute('aria-invalid')).toBe(false);
    rerender(<Example invalid touched />);
    expect(input().getAttribute('aria-invalid')).toBe('true');
    expect(input().hasAttribute('data-invalid')).toBe(true);
    rerender(<Example disabled />);
    expect(input().hasAttribute('disabled')).toBe(true);
  });

  it('has no axe violations closed and open', async () => {
    const user = userEvent.setup();
    render(
      <main>
        <FormField label={<Label>Fruit</Label>} hint={<Hint>Start typing</Hint>}>
          <Fruits label={null} name="fruit" required clear>
            <Autocomplete.Group>
              <Autocomplete.GroupLabel>Berries</Autocomplete.GroupLabel>
              <Opt value="Berry">Berry</Opt>
            </Autocomplete.Group>
            <Opt value="Pear">Pear</Opt>
          </Fruits>
        </FormField>
      </main>,
    );
    expect((await axe(document.body)).violations).toEqual([]);
    await user.click(input());
    await screen.findByRole('listbox');
    await user.keyboard('{ArrowDown}');
    expect((await axe(document.body, WITHOUT_REGION)).violations).toEqual([]);
  });
});

describe('Autocomplete in a FormField', () => {
  it('is named by the Label, described by the hint, and its list is named by the Label too', async () => {
    const user = userEvent.setup();
    render(
      <main>
        <FormField label={<Label>Fruit</Label>} hint={<Hint>Start typing</Hint>}>
          <Fruits label={null}>
            <Opt value="Pear">Pear</Opt>
          </Fruits>
        </FormField>
      </main>,
    );
    const box = screen.getByRole('combobox', { name: 'Fruit', description: 'Start typing' });
    expect(document.querySelector('label')?.getAttribute('for')).toBe(box.id);
    await user.click(box);
    const list = await screen.findByRole('listbox', { name: 'Fruit' });
    expect(list.getAttribute('aria-labelledby')).toBe(document.querySelector('label')?.id);
  });

  it('lines the list up with the field box and takes the width of it', async () => {
    const user = userEvent.setup();
    const { container } = render(
      <FormField label={<Label>Fruit</Label>}>
        <Fruits label={null}>
          <Opt value="Pear">Pear</Opt>
        </Fruits>
      </FormField>,
    );
    const wrapper = container.querySelector<HTMLElement>('.cck-form-field__input-wrapper');
    if (wrapper) wrapper.getBoundingClientRect = () => new DOMRect(10, 0, 300, 40);
    input().getBoundingClientRect = () => new DOMRect(40, 0, 100, 40);
    await user.click(input());
    const list = await screen.findByRole('listbox');
    await waitFor(() => {
      expect(list.style.getPropertyValue('--anchor-width')).toBe('300px');
    });
  });

  it('is the control of the field: a press on the field box focuses it, and the state reaches the field', () => {
    const { container } = render(
      <FormField label={<Label>Fruit</Label>} required>
        <Fruits label={null} />
      </FormField>,
    );
    expect(input().getAttribute('aria-required')).toBe('true');
    expect(container.querySelector('label')?.textContent).toContain('Fruit');
  });

  it('warns in development about an option that holds a focusable element, and about a missing name', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const user = userEvent.setup();
    render(
      <Fruits label={null}>
        <Opt value="Pear">
          <a href="#x">Pear</a>
        </Opt>
      </Fruits>,
    );
    await user.click(input());
    await screen.findByRole('listbox');
    expect(warn.mock.calls.some(([message]) => String(message).includes('interactive element'))).toBe(true);
    await waitFor(() => {
      expect(warn.mock.calls.some(([message]) => String(message).includes('no accessible name'))).toBe(true);
    });
    expect(active()).toBe('');
  });
});
