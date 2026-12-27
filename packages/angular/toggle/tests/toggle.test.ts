import { toggleAnatomy } from '@cocokits/machines/toggle';
import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CckToggleImports } from '../index';

@Component({
  imports: [...CckToggleImports],
  template: `
    <button
      cckToggle
      [(pressed)]="pressed"
      [disabled]="disabled()"
      (pressedChange)="reports.push($event)"
      (click)="onClick($event)"
    >
      Bold
    </button>
  `,
})
class Host {
  readonly pressed = signal(false);
  readonly disabled = signal(false);
  readonly veto = signal(false);
  readonly reports: boolean[] = [];

  onClick(event: Event): void {
    if (this.veto()) event.preventDefault();
  }
}

const toggle = (): HTMLButtonElement => screen.getByRole<HTMLButtonElement>('button', { name: 'Bold' });

describe('Toggle', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders the root contract', async () => {
    await render(Host);
    expect(toggle().tagName).toBe('BUTTON');
    expect(toggle().getAttribute('type')).toBe('button');
    expect(toggle().classList.contains(toggleAnatomy.classes.root)).toBe(true);
    expect(toggle().getAttribute('aria-pressed')).toBe('false');
    expect(toggle().hasAttribute('data-pressed')).toBe(false);
    expect(toggle().hasAttribute('data-disabled')).toBe(false);
    expect(toggle().hasAttribute('role')).toBe(false);
    expect(toggle().hasAttribute('tabindex')).toBe(false);
  });

  it.each([
    ['click', (user: ReturnType<typeof userEvent.setup>) => user.click(toggle())],
    ['Enter', async (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{Enter}')],
    ['Space', async (user: ReturnType<typeof userEvent.setup>) => user.keyboard(' ')],
  ])('flips on %s and reports once per press', async (_name, press) => {
    const { fixture } = await render(Host);
    const user = userEvent.setup();
    toggle().focus();
    await press(user);
    expect(toggle().getAttribute('aria-pressed')).toBe('true');
    expect(toggle().hasAttribute('data-pressed')).toBe(true);
    expect(fixture.componentInstance.pressed()).toBe(true);
    await press(user);
    expect(toggle().getAttribute('aria-pressed')).toBe('false');
    expect(toggle().hasAttribute('data-pressed')).toBe(false);
    expect(fixture.componentInstance.reports).toEqual([true, false]);
  });

  it('keeps the state and reports nothing when a click handler of the consumer prevents the default', async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.veto.set(true);
    await userEvent.setup().click(toggle());
    expect(toggle().getAttribute('aria-pressed')).toBe('false');
    expect(fixture.componentInstance.reports).toEqual([]);
  });

  it('reports nothing when the parent writes pressed', async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.pressed.set(true);
    fixture.detectChanges();
    expect(toggle().getAttribute('aria-pressed')).toBe('true');
    expect(toggle().hasAttribute('data-pressed')).toBe(true);
    expect(fixture.componentInstance.reports).toEqual([]);
  });

  it('changes nothing while disabled', async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.disabled.set(true);
    fixture.detectChanges();
    expect(toggle().disabled).toBe(true);
    expect(toggle().hasAttribute('data-disabled')).toBe(true);
    await userEvent.setup().click(toggle());
    expect(toggle().getAttribute('aria-pressed')).toBe('false');
    expect(fixture.componentInstance.reports).toEqual([]);
  });

  it('is disabled by a disabling fieldset', async () => {
    await render(`<fieldset disabled><button cckToggle>Bold</button></fieldset>`, { imports: [...CckToggleImports] });
    await vi.waitFor(() => {
      expect(toggle().hasAttribute('data-disabled')).toBe(true);
    });
    expect(toggle().disabled).toBe(true);
  });

  it('does not keep the value attribute on the button', async () => {
    await render(`<button cckToggle value="bold">Bold</button>`, { imports: [...CckToggleImports] });
    expect(toggle().hasAttribute('value')).toBe(false);
  });

  it('keeps the tabindex of the author outside a group, static and bound', async () => {
    const { fixture } = await render(
      `<button cckToggle tabindex="-1">Bold</button><button cckToggle [tabindex]="stop()">Italic</button>`,
      { imports: [...CckToggleImports], componentProperties: { stop: signal<number | undefined>(-1) } },
    );
    const italic = screen.getByRole('button', { name: 'Italic' });
    expect(toggle().getAttribute('tabindex')).toBe('-1');
    expect(italic.getAttribute('tabindex')).toBe('-1');
    fixture.componentInstance.stop.set(0);
    fixture.detectChanges();
    expect(italic.getAttribute('tabindex')).toBe('0');
    fixture.componentInstance.stop.set(undefined);
    fixture.detectChanges();
    expect(italic.hasAttribute('tabindex')).toBe(false);
  });

  it('logs one error in development for a Toggle with no accessible name', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await render(`<button cckToggle><svg></svg></button>`, { imports: [...CckToggleImports] });
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]?.[0])).toContain('CocoKits: a Toggle has no accessible name');
  });

  it('logs nothing for an icon-only Toggle with an aria-label', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await render(`<button cckToggle aria-label="Bold"><svg></svg></button>`, { imports: [...CckToggleImports] });
    expect(error).not.toHaveBeenCalled();
  });
});
