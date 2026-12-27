import { Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, form, required as requiredRule, validate } from '@angular/forms/signals';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CckToggleGroup, type ToggleGroupChangeDetails } from '../index';
import { imports, item, must, pressedNames } from './fixtures';

const buttons =
  '<button cckToggle value="bold">Bold</button><button cckToggle value="italic">Italic</button><button cckToggle value="underline">Underline</button>';

@Component({
  imports,
  template: `
    <form aria-label="Style form">
      <cck-toggle-group
        aria-label="Text style"
        name="style"
        [multiple]="multiple()"
        [required]="required()"
        [(value)]="value"
        (valueChangeDetails)="events.push($event)"
      >
        <button cckToggle value="bold">Bold</button>
        <button cckToggle value="italic">Italic</button>
        <button cckToggle value="underline">Underline</button>
      </cck-toggle-group>
    </form>
  `,
})
class NativeForm {
  readonly value = signal<string | readonly string[] | null>('bold');
  readonly multiple = signal(false);
  readonly required = signal(false);
  readonly events: ToggleGroupChangeDetails[] = [];
}

const formElement = (): HTMLFormElement => screen.getByRole<HTMLFormElement>('form');
const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

describe('Toggle group in a native form', () => {
  it('submits one entry per pressed value and none when empty', async () => {
    const { fixture } = await render(NativeForm);
    const host = fixture.componentInstance;
    expect(new FormData(formElement()).getAll('style')).toEqual(['bold']);
    host.multiple.set(true);
    host.value.set(['underline', 'bold']);
    fixture.detectChanges();
    expect(new FormData(formElement()).getAll('style')).toEqual(['underline', 'bold']);
    host.value.set([]);
    fixture.detectChanges();
    expect(new FormData(formElement()).has('style')).toBe(false);
  });

  it('renders no hidden input without a name', async () => {
    const { container } = await render(
      `<form aria-label="f"><cck-toggle-group aria-label="x" value="a" required><button cckToggle value="a">A</button></cck-toggle-group></form>`,
      { imports },
    );
    expect(container.querySelectorAll('cck-toggle-group input')).toHaveLength(0);
  });

  it('blocks the submit while required and empty, shows the invalid state and focuses the tab stop', async () => {
    const { fixture, container } = await render(NativeForm);
    const host = fixture.componentInstance;
    host.required.set(true);
    host.value.set(null);
    fixture.detectChanges();
    const root = must(container.querySelector('cck-toggle-group'));
    expect(formElement().checkValidity()).toBe(false);
    expect(root.hasAttribute('data-required')).toBe(true);
    expect(root.getAttribute('aria-required')).toBe('true');
    expect(root.hasAttribute('data-invalid')).toBe(false);
    formElement().requestSubmit();
    await settle();
    fixture.detectChanges();
    expect(root.hasAttribute('data-invalid')).toBe(true);
    expect(root.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(item('Bold'));
    await userEvent.setup().click(item('Italic'));
    expect(formElement().checkValidity()).toBe(true);
    expect(root.hasAttribute('data-invalid')).toBe(false);
  });

  it('shows the invalid state after a submit of a novalidate form, again after a reset, and hides it on the reset', async () => {
    const { fixture } = await render(
      `<form aria-label="f" novalidate (submit)="$event.preventDefault()">
        <cck-toggle-group aria-label="x" required><button cckToggle value="a">A</button></cck-toggle-group>
      </form>`,
      { imports },
    );
    const root = screen.getByRole('radiogroup');
    const owner = screen.getByRole<HTMLFormElement>('form');
    expect(root.hasAttribute('data-invalid')).toBe(false);
    for (let round = 0; round < 2; round++) {
      owner.requestSubmit();
      await fixture.whenStable();
      expect(root.hasAttribute('data-invalid')).toBe(true);
      expect(root.getAttribute('aria-invalid')).toBe('true');
      owner.reset();
      await new Promise((resolve) => setTimeout(resolve, 0));
      await fixture.whenStable();
      expect(root.hasAttribute('data-invalid')).toBe(false);
    }
  });

  it('shows the invalid state again on the next submit after reset() cleared it', async () => {
    const { fixture } = await render(
      `<form aria-label="f" novalidate (submit)="$event.preventDefault()">
        <cck-toggle-group #group="cckToggleGroup" aria-label="x" required><button cckToggle value="a">A</button></cck-toggle-group>
        <button type="button" (click)="group.reset()">clear</button>
      </form>`,
      { imports },
    );
    const root = screen.getByRole('radiogroup');
    const owner = screen.getByRole<HTMLFormElement>('form');
    owner.requestSubmit();
    await fixture.whenStable();
    screen.getByText('clear').click();
    await fixture.whenStable();
    expect(root.hasAttribute('data-invalid')).toBe(false);
    owner.requestSubmit();
    await fixture.whenStable();
    expect(root.hasAttribute('data-invalid')).toBe(true);
  });

  it('stays without the invalid state when the submit handler calls reset()', async () => {
    const { fixture } = await render(
      `<form aria-label="f" novalidate (submit)="$event.preventDefault(); group.reset()">
        <cck-toggle-group #group="cckToggleGroup" aria-label="x" required><button cckToggle value="a">A</button></cck-toggle-group>
      </form>`,
      { imports },
    );
    const root = screen.getByRole('radiogroup');
    screen.getByRole<HTMLFormElement>('form').requestSubmit();
    await fixture.whenStable();
    expect(root.hasAttribute('data-invalid')).toBe(false);
  });

  it('ties the hidden inputs to a form elsewhere with form', async () => {
    await render(
      `<form id="other" aria-label="Other"></form>
       <cck-toggle-group aria-label="x" name="style" form="other" value="a"><button cckToggle value="a">A</button></cck-toggle-group>`,
      { imports },
    );
    expect(new FormData(screen.getByRole<HTMLFormElement>('form')).getAll('style')).toEqual(['a']);
  });

  it.each([
    ['single', false, 'bold', 'italic'],
    ['multiple', true, ['bold'], ['bold', 'italic']],
  ] as const)('restores the mount value on reset and reports once (%s)', async (_name, multiple, start, pressed) => {
    const { fixture } = await render(NativeForm, {
      componentProperties: {
        multiple: signal<boolean>(multiple),
        value: signal<string | readonly string[] | null>(start),
      },
    });
    const host = fixture.componentInstance;
    await fixture.whenStable();
    formElement().reset();
    await settle();
    expect(host.events).toEqual([]);
    await userEvent.setup().click(item('Italic'));
    expect(host.value()).toEqual(pressed);
    host.events.length = 0;
    formElement().reset();
    await settle();
    fixture.detectChanges();
    expect(host.value()).toEqual(start);
    expect(host.events.map((e) => [e.value, e.reason])).toEqual([[start, 'form-reset']]);
    expect(pressedNames()).toEqual(['Bold']);
  });

  it.each([
    { turned: 'on', from: false, change: ['italic'], empty: [] },
    { turned: 'off', from: true, change: 'italic', empty: null },
  ])(
    'after multiple turned $turned, reports nothing on reset while untouched and still resets a real change',
    async ({ from, change, empty }) => {
      const { fixture } = await render(NativeForm, {
        componentProperties: {
          multiple: signal(from),
          value: signal<string | readonly string[] | null>(null),
        },
      });
      const host = fixture.componentInstance;
      await fixture.whenStable();
      host.multiple.set(!from);
      await fixture.whenStable();
      formElement().reset();
      await settle();
      expect(host.events).toEqual([]);
      await userEvent.setup().click(item('Italic'));
      expect(pressedNames()).toEqual(['Italic']);
      formElement().reset();
      await settle();
      fixture.detectChanges();
      expect(pressedNames()).toEqual([]);
      expect(host.events.map((e) => [e.value, e.reason])).toEqual([
        [change, 'user'],
        [empty, 'form-reset'],
      ]);
    },
  );

  it('reports nothing on a reset when the user pressed and released a Toggle of an empty multiple group', async () => {
    const { fixture } = await render(NativeForm, {
      componentProperties: { multiple: signal(true), value: signal<string | readonly string[] | null>(null) },
    });
    const host = fixture.componentInstance;
    await fixture.whenStable();
    const user = userEvent.setup();
    await user.click(item('Italic'));
    await user.click(item('Italic'));
    expect(host.events.map((e) => [e.value, e.reason])).toEqual([
      [['italic'], 'user'],
      [[], 'user'],
    ]);
    formElement().reset();
    await settle();
    expect(host.events).toHaveLength(2);
  });

  it('reports nothing on a reset when the value is none as at mount, written as undefined', async () => {
    const { fixture } = await render(NativeForm, {
      componentProperties: { value: signal<string | readonly string[] | null>(null) },
    });
    const host = fixture.componentInstance;
    await fixture.whenStable();
    host.value.set(undefined as unknown as null);
    await fixture.whenStable();
    formElement().reset();
    await settle();
    expect(host.events).toEqual([]);
  });

  it('disables the group and every Toggle through a disabling fieldset', async () => {
    const { container } = await render(
      `<fieldset disabled><cck-toggle-group aria-label="x">${buttons}</cck-toggle-group></fieldset>`,
      { imports },
    );
    await waitFor(() => {
      expect(must(container.querySelector('cck-toggle-group')).hasAttribute('data-disabled')).toBe(true);
    });
    expect(['Bold', 'Italic', 'Underline'].map((n) => item(n).disabled)).toEqual([true, true, true]);
  });
});

describe('Toggle group with forms libraries', () => {
  it('binds with Signal Forms: updates the model, invalidates while empty and marks touched once', async () => {
    @Component({
      imports: [...imports, FormField],
      template: `
        <cck-toggle-group aria-label="Style" multiple [formField]="f.style" (touch)="touches = touches + 1">
          ${buttons}
        </cck-toggle-group>
        <button type="button">after</button>
      `,
    })
    class SignalHost {
      touches = 0;
      readonly model = signal<{ style: string[] }>({ style: [] });
      readonly f = form(this.model, (path) => {
        requiredRule(path.style);
        // Signal Forms counts an empty list as filled: the empty list is the error.
        validate(path.style, ({ value }) => (value().length === 0 ? { kind: 'required' } : undefined));
      });
    }
    const { fixture, container } = await render(SignalHost);
    const host = fixture.componentInstance;
    const root = must(container.querySelector('cck-toggle-group'));
    await fixture.whenStable();
    expect(host.f.style().invalid()).toBe(true);
    expect(root.hasAttribute('data-required')).toBe(true);
    const user = userEvent.setup();
    await user.click(item('Bold'));
    await user.click(item('Italic'));
    expect(host.f.style().value()).toEqual(['bold', 'italic']);
    expect(host.f.style().invalid()).toBe(false);
    await user.click(screen.getByText('after'));
    expect(host.touches).toBe(1);
    expect(host.f.style().touched()).toBe(true);
    host.model.set({ style: ['underline'] });
    fixture.detectChanges();
    expect(pressedNames()).toEqual(['Underline']);
    const group = fixture.debugElement.children[0]?.injector.get(CckToggleGroup);
    group.reset();
    expect(root.hasAttribute('data-invalid')).toBe(false);
  });

  it('binds with [formControl]', async () => {
    @Component({
      imports: [...imports, ReactiveFormsModule],
      template: `<cck-toggle-group aria-label="Style" [formControl]="control">${buttons}</cck-toggle-group>`,
    })
    class ReactiveHost {
      readonly control = new FormControl<string | null>('italic');
    }
    const { fixture } = await render(ReactiveHost);
    expect(pressedNames()).toEqual(['Italic']);
    await userEvent.setup().click(item('Bold'));
    expect(fixture.componentInstance.control.value).toBe('bold');
    fixture.componentInstance.control.disable();
    fixture.detectChanges();
    expect(item('Bold').disabled).toBe(true);
    expect(must(document.querySelector('cck-toggle-group')).hasAttribute('data-disabled')).toBe(true);
  });

  it('binds with ngModel', async () => {
    @Component({
      imports: [...imports, FormsModule],
      template: `<cck-toggle-group aria-label="Style" multiple [(ngModel)]="style">${buttons}</cck-toggle-group>`,
    })
    class ModelHost {
      style: string[] = ['italic'];
    }
    const { fixture } = await render(ModelHost);
    await fixture.whenStable();
    expect(pressedNames()).toEqual(['Italic']);
    await userEvent.setup().click(item('Bold'));
    expect(fixture.componentInstance.style).toEqual(['italic', 'bold']);
    vi.restoreAllMocks();
  });
});
