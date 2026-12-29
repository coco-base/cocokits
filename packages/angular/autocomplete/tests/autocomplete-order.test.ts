import { Component, signal } from '@angular/core';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckAutocompleteImports } from '../index';
import { gone, input } from './helpers';
import { stubOverlayApis } from './overlay-stubs';

@Component({
  imports: [...CckAutocompleteImports],
  template: `
    <input
      [cckAutocomplete]="auto"
      aria-label="Dish"
      [value]="value()"
      (valueChange)="value.set($event); told('value ' + $event)"
      (inputValueChange)="told('text ' + $event)"
    />
    <cck-autocomplete
      #auto="cckAutocomplete"
      [requireSelection]="requireSelection()"
      (optionSelected)="told('option')"
      (opened)="told('opened')"
      (closed)="told('closed')"
    >
      <cck-autocomplete-option value="Cake">Cake</cck-autocomplete-option>
      <cck-autocomplete-option value="Pizza">Pizza</cck-autocomplete-option>
    </cck-autocomplete>
    <button id="after">After</button>
  `,
})
class Host {
  readonly value = signal<string | null | undefined>('Cake');
  readonly requireSelection = signal(true);
  leaveOnValue = false;
  events: string[] = [];
  told(event: string): void {
    this.events.push(event);
    if (this.leaveOnValue && event.startsWith('value')) document.getElementById('after')?.focus();
  }
}

describe('Autocomplete, the order of the events', () => {
  /** The option that scrolls, with the place of the list at that moment. */
  const scrolled: string[] = [];
  beforeEach(() => {
    scrolled.length = 0;
    stubOverlayApis();
    Element.prototype.scrollIntoView = function (this: Element) {
      const side = this.closest('[data-side]')?.getAttribute('data-side') ?? 'no place';
      scrolled.push(`${this.textContent.trim()} ${side}`);
    };
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function open(leaveOnValue = false): Promise<{ host: Host; user: ReturnType<typeof userEvent.setup> }> {
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    await user.click(input());
    await screen.findByRole('listbox');
    host.leaveOnValue = leaveOnValue;
    host.events = [];
    return { host, user };
  }

  const chosen = ['value Pizza', 'text Pizza', 'option', 'closed'];

  it('tells the value, the text and the option before the close, for a press and for Enter', async () => {
    const { host, user } = await open();
    await user.click(screen.getByRole('option', { name: 'Pizza' }));
    await gone();
    expect(host.events).toEqual(chosen);
    host.value.set('Cake');
    await user.keyboard('{ArrowDown}');
    await screen.findByRole('listbox');
    await user.keyboard('{ArrowDown}');
    host.events = [];
    await user.keyboard('{Enter}');
    await gone();
    expect(host.events).toEqual(chosen);
  });

  it.each(['{Escape}', '{Tab}', '{Alt>}{ArrowUp}{/Alt}'])('tells the text before the close by %s', async (keys) => {
    const { host, user } = await open();
    await user.type(input(), 'z');
    host.events = [];
    await user.keyboard(keys);
    await gone();
    expect(host.events).toEqual(['text Cake', 'closed']);
  });

  it('tells one close when the value handler moves the focus away', async () => {
    const { host, user } = await open(true);
    await user.click(screen.getByRole('option', { name: 'Pizza' }));
    await gone();
    expect(host.events.filter((event) => event === 'closed')).toHaveLength(1);
    expect(host.events[0]).toBe('value Pizza');
    expect(host.value()).toBe('Pizza');
    expect(input().value).toBe('Pizza');
  });

  it('scrolls to the chosen option once the list is placed', async () => {
    const user = userEvent.setup();
    await render(Host);
    input().focus();
    await user.keyboard('{ArrowDown}');
    await waitFor(() => {
      expect(scrolled).toEqual(['Cake bottom']);
    });
  });
});
