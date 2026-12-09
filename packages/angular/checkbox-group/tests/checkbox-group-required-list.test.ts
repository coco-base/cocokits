import { Component, signal } from '@angular/core';
import { FormField, FormRoot, form, required } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { CckCheckboxImports } from '@cocokits/angular/checkbox';
import { describe, expect, it } from 'vitest';
import { CckCheckboxGroupImports } from '../index';

let sent = 0;

@Component({
  imports: [FormField, FormRoot, ...CckCheckboxGroupImports, ...CckCheckboxImports],
  template: `
    <form [formRoot]="f">
      <cck-checkbox-group [formField]="f.topics" aria-label="Toppings">
        <cck-checkbox submitValue="ham">Ham</cck-checkbox>
        <cck-checkbox submitValue="corn">Corn</cck-checkbox>
      </cck-checkbox-group>
      <button type="submit">send</button>
    </form>
  `,
})
class Host {
  readonly state = signal<{ topics: string[] }>({ topics: [] });
  readonly f = form(
    this.state,
    (path) => {
      required(path.topics);
    },
    {
      submission: {
        action: () => {
          sent += 1;
          return Promise.resolve(undefined);
        },
      },
    },
  );
}

@Component({
  imports: [FormField, ...CckCheckboxGroupImports, ...CckCheckboxImports],
  template: `
    <cck-checkbox-group [formField]="f.topics" aria-label="Toppings">
      <cck-checkbox submitValue="ham">Ham</cck-checkbox>
    </cck-checkbox-group>
  `,
})
class Plain {
  readonly f = form(signal<{ topics: string[] }>({ topics: [] }));
}

describe('Checkbox group required report', () => {
  it('reports one required error while required and nothing is checked', async () => {
    sent = 0;
    const { fixture } = await render(Host);
    const topics = fixture.componentInstance.f.topics;
    const read = (): [boolean, string[]] => {
      fixture.detectChanges();
      return [
        topics().invalid(),
        topics()
          .errors()
          .map((error) => error.kind),
      ];
    };
    expect(read()).toEqual([true, ['required']]);
    await userEvent.click(screen.getByRole('button', { name: 'send' }));
    expect(sent).toBe(0);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Ham' }));
    expect(read()).toEqual([false, []]);
    await userEvent.click(screen.getByRole('button', { name: 'send' }));
    expect(sent).toBe(1);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Ham' }));
    expect(read()).toEqual([true, ['required']]);
  });

  it('reports nothing while the field is not required', async () => {
    const { fixture } = await render(Plain);
    expect(fixture.componentInstance.f.topics().invalid()).toBe(false);
  });
});
