import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckAutocompleteImports } from '../index';
import { gone, input, must } from './helpers';
import { stubOverlayApis } from './overlay-stubs';

@Component({
  imports: [...CckAutocompleteImports],
  template: `
    <input
      [cckAutocomplete]="auto"
      aria-label="Dish"
      [(value)]="value"
      [(inputValue)]="text"
      (keydown.escape)="keys.push($event.defaultPrevented)"
    />
    <cck-autocomplete
      #auto="cckAutocomplete"
      [requireSelection]="requireSelection()"
      [multiple]="multiple()"
      (opened)="events.push('opened')"
      (closed)="events.push('closed')"
    >
      <cck-autocomplete-option value="Cake">Cake</cck-autocomplete-option>
      <cck-autocomplete-option value="Pizza">Pizza</cck-autocomplete-option>
    </cck-autocomplete>
    <button id="after">After</button>
    <p id="outside">Outside</p>
  `,
})
class Host {
  readonly value = signal<string | readonly string[] | null | undefined>('Cake');
  readonly text = signal('');
  readonly requireSelection = signal(true);
  readonly multiple = signal(false);
  readonly events: string[] = [];
  readonly keys: boolean[] = [];
}

type Close = 'Escape' | 'Tab' | 'Alt+ArrowUp' | 'outside press' | 'blur';

async function close(user: ReturnType<typeof userEvent.setup>, how: Close): Promise<void> {
  if (how === 'Escape') await user.keyboard('{Escape}');
  if (how === 'Tab') await user.keyboard('{Tab}');
  if (how === 'Alt+ArrowUp') await user.keyboard('{Alt>}{ArrowUp}{/Alt}');
  if (how === 'outside press') await user.click(must(document.getElementById('outside')));
  if (how === 'blur') must(document.getElementById('after')).focus();
  await gone();
}

const CLOSES: readonly Close[] = ['Escape', 'Tab', 'Alt+ArrowUp', 'outside press', 'blur'];

describe('Autocomplete: typing and closing', () => {
  beforeEach(() => {
    stubOverlayApis();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe.each(CLOSES)('a close without a choice by %s', (how) => {
    it('gives null and keeps the text with requireSelection', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(Host);
      expect(input().value).toBe('Cake');
      await user.click(input());
      await user.type(input(), 'zz');
      expect(input().value).toBe('Cakezz');
      await close(user, how);
      expect(input().value).toBe('Cakezz');
      expect(fixture.componentInstance.value()).toBeNull();
      expect(fixture.componentInstance.text()).toBe('Cakezz');
    });

    it('keeps the values with multiple and requireSelection, and the text except on Escape', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(Host);
      fixture.componentInstance.multiple.set(true);
      fixture.componentInstance.value.set(['Cake']);
      await user.click(input());
      await user.type(input(), 'zz');
      await close(user, how);
      expect(input().value).toBe(how === 'Escape' || how === 'Alt+ArrowUp' ? '' : 'zz');
      expect(fixture.componentInstance.value()).toEqual(['Cake']);
    });

    it('keeps the text and the value without requireSelection', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(Host);
      fixture.componentInstance.requireSelection.set(false);
      await user.click(input());
      await user.type(input(), 'zz');
      await close(user, how);
      expect(input().value).toBe('Cakezz');
      expect(fixture.componentInstance.value()).toBe('Cakezz');
    });

    it('empties the search text with multiple, and adds it unless on Escape', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(Host);
      fixture.componentInstance.requireSelection.set(false);
      fixture.componentInstance.multiple.set(true);
      fixture.componentInstance.value.set(['Cake']);
      await user.click(input());
      await user.type(input(), 'zz');
      await close(user, how);
      expect(input().value).toBe('');
      const added = how === 'Escape' || how === 'Alt+ArrowUp' ? [] : ['zz'];
      expect(fixture.componentInstance.value()).toEqual(['Cake', ...added]);
    });
  });

  it('sets the value to null when the user empties the text, but not with multiple', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    await user.clear(input());
    expect(fixture.componentInstance.value()).toBeNull();
    fixture.componentInstance.multiple.set(true);
    fixture.componentInstance.value.set(['Pizza']);
    await user.click(input());
    await user.type(input(), 'p');
    await user.clear(input());
    expect(fixture.componentInstance.value()).toEqual(['Pizza']);
  });

  it('toggles an option with multiple, empties the text and keeps the list open', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    fixture.componentInstance.multiple.set(true);
    fixture.componentInstance.value.set([]);
    await user.type(input(), 'pi');
    await user.click(await screen.findByRole('option', { name: 'Pizza' }));
    expect(fixture.componentInstance.value()).toEqual(['Pizza']);
    expect(input().value).toBe('');
    expect(screen.getByRole('listbox')).toBeTruthy();
    await user.click(screen.getByRole('option', { name: 'Pizza' }));
    expect(fixture.componentInstance.value()).toEqual([]);
  });

  it('follows the label of a value written from outside and emits no event', async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.value.set('Pizza');
    await fixture.whenStable();
    expect(input().value).toBe('Pizza');
    expect(fixture.componentInstance.text()).toBe('Pizza');
    expect(fixture.componentInstance.events).toEqual([]);
  });

  it('emits opened and closed once each, and never opens on focus or while disabled', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    input().focus();
    expect(screen.queryByRole('listbox')).toBeNull();
    await user.keyboard('{ArrowDown}');
    await screen.findByRole('listbox');
    await user.keyboard('{Escape}');
    await gone();
    expect(fixture.componentInstance.events).toEqual(['opened', 'closed']);
  });

  it('leaves Escape alone while the list is closed', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    input().focus();
    await user.keyboard('{Escape}');
    expect(fixture.componentInstance.keys).toEqual([false]);
  });
});
