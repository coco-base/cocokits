import { signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { CckCheckboxImports } from '@cocokits/angular/checkbox';
import { describe, expect, it } from 'vitest';
import { CckCheckboxGroupImports } from '../index';

const box = (name: string): HTMLInputElement => screen.getByRole<HTMLInputElement>('checkbox', { name });
const checkedBoxes = (): string[] => ['Ham', 'Corn'].filter((name) => box(name).checked);

interface View {
  /** Every report: who sent it, then the value. */
  readonly log: unknown[][];
  readonly settle: () => Promise<void>;
}

async function show(start: readonly string[]): Promise<View> {
  const log: unknown[][] = [];
  const { fixture } = await render(
    `<form>
      <cck-checkbox-group
        aria-label="Toppings"
        [(value)]="value"
        (valueChange)="log.push(['group', $event])"
        (valueChangeDetails)="log.push(['group details', $event.value, $event.reason])"
      >
        <cck-checkbox
          submitValue="ham"
          (checkedChange)="log.push(['ham', $event])"
          (checkedChangeDetails)="log.push(['ham details', $event.value, $event.reason])"
          >Ham</cck-checkbox
        >
        <cck-checkbox submitValue="corn">Corn</cck-checkbox>
      </cck-checkbox-group>
    </form>`,
    {
      imports: [...CckCheckboxGroupImports, ...CckCheckboxImports],
      componentProperties: { log, value: signal(start) },
    },
  );
  const settle = async (): Promise<void> => {
    fixture.detectChanges();
    await fixture.whenStable();
  };
  await settle();
  return { log, settle };
}

describe('Checkbox group, who reports a change', () => {
  it('reports a click once by the group, and the checkbox sends no event of its own', async () => {
    const { log, settle } = await show([]);
    expect(log).toEqual([]);
    box('Ham').click();
    await settle();
    expect(checkedBoxes()).toEqual(['Ham']);
    expect(log).toEqual([
      ['group', ['ham']],
      ['group details', ['ham'], 'user'],
    ]);
  });

  it('reports a form reset once by the group, and the checkbox sends no event of its own', async () => {
    const { log, settle } = await show(['corn']);
    box('Ham').click();
    await settle();
    log.length = 0;
    document.querySelector('form')?.reset();
    // The reset is answered in the next task.
    await new Promise((resolve) => setTimeout(resolve));
    await settle();
    expect(checkedBoxes()).toEqual(['Corn']);
    expect(log).toEqual([
      ['group', ['corn']],
      ['group details', ['corn'], 'form-reset'],
    ]);
  });

  it('works from the newest state for two clicks before a render', async () => {
    const { log, settle } = await show([]);
    box('Ham').click();
    box('Corn').click();
    await settle();
    expect(checkedBoxes()).toEqual(['Ham', 'Corn']);
    expect(log.filter(([sender]) => sender === 'group')).toEqual([
      ['group', ['ham']],
      ['group', ['ham', 'corn']],
    ]);
  });
});
