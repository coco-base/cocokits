import { Component, signal } from '@angular/core';
import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckLabelImports } from '@cocokits/angular/label';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CckChipListImports } from '../index';
import { must } from './fixtures';

const imports = [...CckChipListImports, ...CckFormFieldImports, ...CckLabelImports];
const textbox = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('textbox');
const removeOf = (text: string): HTMLElement => screen.getByRole('button', { name: `Remove ${text}` });
const after = (): HTMLElement => screen.getByRole('button', { name: 'after' });
const listRoot = (): HTMLElement => must(document.querySelector<HTMLElement>('cck-chip-list'));
const noTextBox = (): void => {
  expect(document.querySelector('.cck-chip-list__input')).toBeNull();
};

@Component({
  imports,
  template: `
    <cck-chip-list aria-label="Tags" delimiter="," [max]="max()" [(value)]="value" (touch)="touch()" />
    <button type="button">after</button>
  `,
})
class Host {
  readonly value = signal<string[]>([]);
  readonly max = signal(1);
  readonly touch = vi.fn();
}

async function mount(
  value: string[],
  max: number,
): Promise<{ user: UserEvent; host: Host; stable: () => Promise<unknown> }> {
  const { fixture } = await render(Host, { imports });
  fixture.componentInstance.max.set(max);
  fixture.componentInstance.value.set(value);
  await fixture.whenStable();
  return { user: userEvent.setup(), host: fixture.componentInstance, stable: () => fixture.whenStable() };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Chip list: the chip that fills the list', () => {
  it.each([
    ['Enter', 'b{Enter}'],
    ['the delimiter', 'b,'],
  ])('takes the text box away and keeps the focus in the list, added by %s', async (_name, keys) => {
    const { user, host, stable } = await mount(['a'], 2);
    await user.type(textbox(), keys);
    await stable();
    expect(host.value()).toEqual(['a', 'b']);
    noTextBox();
    expect(document.activeElement).toBe(listRoot());
    expect(host.touch).not.toHaveBeenCalled();
    expect(listRoot().hasAttribute('data-focused')).toBe(true);
    expect(listRoot().hasAttribute('data-touched')).toBe(false);
  });

  it('ends the visit once when the focus then leaves', async () => {
    const { user, host, stable } = await mount([], 1);
    await user.type(textbox(), 'a{Enter}');
    await stable();
    await user.click(after());
    await stable();
    expect(host.touch).toHaveBeenCalledTimes(1);
    expect(listRoot().hasAttribute('data-touched')).toBe(true);
    expect(listRoot().hasAttribute('data-focused')).toBe(false);
  });

  it('does not take a focus that is somewhere else', async () => {
    const { host, stable } = await mount([], 1);
    after().focus();
    host.value.set(['a']);
    await stable();
    noTextBox();
    expect(document.activeElement).toBe(after());
  });
});

describe('Chip list: a full list gets room again', () => {
  it('by Backspace, twice, from the list to the text box', async () => {
    const { user, host, stable } = await mount([], 1);
    await user.type(textbox(), 'a{Enter}');
    await stable();
    await user.keyboard('{Backspace}');
    expect(document.activeElement).toBe(removeOf('a'));
    await user.keyboard('{Backspace}');
    expect(host.value()).toEqual([]);
    expect(document.activeElement).toBe(textbox());
    await user.keyboard('b{Enter}');
    expect(host.value()).toEqual(['b']);
  });

  it.each([
    ['a press', (user: UserEvent) => user.click(removeOf('b'))],
    [
      'Enter on the remove button',
      async (user: UserEvent) => {
        removeOf('b').focus();
        await user.keyboard('{Enter}');
      },
    ],
  ])('by %s, with the focus in the text box', async (_name, remove) => {
    const { user, host, stable } = await mount(['a', 'b'], 2);
    await remove(user);
    await stable();
    expect(host.value()).toEqual(['a']);
    expect(document.activeElement).toBe(textbox());
    expect(host.touch).not.toHaveBeenCalled();
  });

  it('keeps the focus in a list that is still full', async () => {
    const { user, host, stable } = await mount(['a', 'b'], 1);
    await user.click(removeOf('b'));
    await stable();
    expect(host.value()).toEqual(['a']);
    noTextBox();
    expect(document.activeElement).toBe(listRoot());
  });
});

describe('Chip list: a full list in a form', () => {
  it('is a group named by the Label, which points at the text box again later', async () => {
    const { fixture } = await render(
      `<cck-form-field><label cckLabel>Tags</label><cck-chip-list [max]="1" [value]="['a']" /></cck-form-field>`,
      { imports },
    );
    await fixture.whenStable();
    const label = screen.getByText('Tags');
    expect(screen.getByRole('group', { name: 'Tags' })).toBe(listRoot());
    expect(label.getAttribute('for')).toBeNull();
    await userEvent.setup().click(removeOf('a'));
    await fixture.whenStable();
    expect(screen.queryByRole('group')).toBeNull();
    expect(screen.getByRole('textbox', { name: 'Tags' })).toBe(textbox());
    expect(label.getAttribute('for')).toBe(textbox().id);
  });

  it('keeps the role the author wrote while there is room', async () => {
    await render(`<cck-chip-list role="region" aria-label="Tags" />`, { imports });
    expect(listRoot().getAttribute('role')).toBe('region');
  });

  it('follows the submit, the fieldset and the reset, also when it starts full', async () => {
    @Component({
      imports,
      template: `<form data-testid="form" (submit)="$event.preventDefault()">
        <fieldset [disabled]="disabled()">
          <cck-chip-list aria-label="Tags" name="t" [max]="1" [value]="['a']" />
        </fieldset>
      </form>`,
    })
    class InForm {
      readonly disabled = signal(false);
    }
    const { fixture } = await render(InForm, { imports });
    const form = screen.getByTestId<HTMLFormElement>('form');
    noTextBox();
    expect(new FormData(form).getAll('t')).toEqual(['a']);
    fireEvent.submit(form);
    await fixture.whenStable();
    expect(listRoot().hasAttribute('data-submitted')).toBe(true);
    fixture.componentInstance.disabled.set(true);
    await waitFor(() => {
      expect(listRoot().hasAttribute('data-disabled')).toBe(true);
    });
    fixture.componentInstance.disabled.set(false);
    await waitFor(() => {
      expect(listRoot().hasAttribute('data-disabled')).toBe(false);
    });
    await userEvent.setup().click(removeOf('a'));
    await fixture.whenStable();
    expect(screen.queryByText('a')).toBeNull();
    form.reset();
    await waitFor(() => {
      expect(screen.getByText('a')).toBeTruthy();
    });
    noTextBox();
  });

  it('warns when nothing names a list that starts full', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await render(`<cck-chip-list [max]="1" [value]="['a']" />`, { imports });
    await waitFor(() => {
      expect(warn).toHaveBeenCalledTimes(1);
    });
    expect(String(warn.mock.calls[0]?.[0])).toContain('has no accessible name');
  });
});
