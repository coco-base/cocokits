import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { CckRadioImports } from '@cocokits/angular/radio';
import { describe, expect, it } from 'vitest';
import { CckRadioGroupImports } from '../index';

/** An author with controlled form state: the app holds `touched` and `submitted` and clears both on its Reset. */
@Component({
  imports: [...CckRadioGroupImports, ...CckRadioImports],
  template: `
    <form (submit)="submit($event)">
      <cck-radio-group aria-label="Plan" required [touched]="touched()" [submitted]="submitted()">
        <cck-radio submitValue="free">Free</cck-radio>
        <cck-radio submitValue="pro">Pro</cck-radio>
      </cck-radio-group>
      <button type="submit">send</button>
      <button type="button" (click)="startOver()">start over</button>
    </form>
  `,
})
class Controlled {
  readonly touched = signal(false);
  readonly submitted = signal(false);

  submit(event: Event): void {
    event.preventDefault();
    this.submitted.set(true);
  }

  startOver(): void {
    this.touched.set(false);
    this.submitted.set(false);
  }
}

const imports = [...CckRadioGroupImports, ...CckRadioImports];

describe('Radio group submitted', () => {
  it('shows the invalid state when submitted is true, and hides it when submitted and touched go false', async () => {
    const { fixture } = await render(Controlled);
    const root = screen.getByRole('radiogroup');
    expect(root.hasAttribute('data-invalid')).toBe(false);
    fixture.componentInstance.submitted.set(true);
    fixture.detectChanges();
    expect(root.getAttribute('aria-invalid')).toBe('true');
    expect(root.hasAttribute('data-invalid')).toBe(true);
    expect(root.hasAttribute('submitted')).toBe(false);
    fixture.componentInstance.touched.set(true);
    fixture.detectChanges();
    fixture.componentInstance.startOver();
    fixture.detectChanges();
    expect(root.hasAttribute('aria-invalid')).toBe(false);
    expect(root.hasAttribute('data-invalid')).toBe(false);
  });

  it('lets a given submitted of false win over a blocked submit', async () => {
    const { fixture } = await render(
      `<form><cck-radio-group aria-label="Plan" required [submitted]="false">
        <cck-radio submitValue="free">Free</cck-radio>
      </cck-radio-group></form>`,
      { imports },
    );
    const root = screen.getByRole('radiogroup');
    root.closest('form')?.checkValidity();
    fixture.detectChanges();
    expect(root.hasAttribute('data-invalid')).toBe(false);
  });

  it('shows the invalid state after a submit of a novalidate form, again after a reset, and hides it on the reset', async () => {
    const { fixture } = await render(
      `<form aria-label="f" novalidate (submit)="$event.preventDefault()">
        <cck-radio-group aria-label="x" required><cck-radio submitValue="a">A</cck-radio></cck-radio-group>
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
        <cck-radio-group #group="cckRadioGroup" aria-label="x" required><cck-radio submitValue="a">A</cck-radio></cck-radio-group>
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
        <cck-radio-group #group="cckRadioGroup" aria-label="x" required><cck-radio submitValue="a">A</cck-radio></cck-radio-group>
      </form>`,
      { imports },
    );
    const root = screen.getByRole('radiogroup');
    screen.getByRole<HTMLFormElement>('form').requestSubmit();
    await fixture.whenStable();
    expect(root.hasAttribute('data-invalid')).toBe(false);
  });

  it('shows the invalid state of an empty required group when submitted is set', async () => {
    await render(
      `<cck-radio-group aria-label="Plan" required submitted>
        <cck-radio submitValue="free">Free</cck-radio>
      </cck-radio-group>`,
      { imports },
    );
    expect(screen.getByRole('radiogroup').hasAttribute('data-invalid')).toBe(true);
  });
});
