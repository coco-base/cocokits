import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { render } from '@testing-library/angular';
import { describe, expect, it, vi } from 'vitest';
import { CckTooltipImports } from '@cocokits/angular/tooltip';
import { dateTimeImports } from './date-time-controls';
import { answersTrue, setup, stubLockEnvironment, table, takesIt } from './lock-close-fixtures';

stubLockEnvironment();

describe.each(table)('a lock that closes an overlay: $name, $lock', (row) => {
  it('reports once, and only the user opens it again', async () => {
    const { reports, isShown, openByUser, set, loseFocus, angularErrors } = await setup(row);
    await openByUser();
    expect(isShown()).toBe(true);
    expect(reports).toEqual([true]);
    reports.length = 0;
    await set({ locked: true });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    // The blur that a browser sends for the locked element adds nothing.
    await loseFocus();
    expect(reports).toEqual([false]);
    await set({ locked: false });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    reports.length = 0;
    await openByUser();
    expect(isShown()).toBe(true);
    expect(reports).toEqual([true]);
    expect(angularErrors()).toEqual([]);
  });

  it('reports once when the browser takes the focus while the lock is rendered', async () => {
    const { reports, isShown, openByUser, set, angularErrors } = await setup(row, { hasBlurInRender: true });
    await openByUser();
    expect(isShown()).toBe(true);
    reports.length = 0;
    await set({ locked: true });
    expect(isShown()).toBe(false);
    await set({ locked: false });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    expect(angularErrors()).toEqual([]);
  });

  it.runIf(row.refusal)('closes also when every close is refused, without asking', async () => {
    const { reports, isShown, openByUser, set, refuse } = await setup(row, { attrs: row.refusal });
    await openByUser();
    expect(isShown()).toBe(true);
    reports.length = 0;
    await set({ locked: true });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    expect(refuse).not.toHaveBeenCalled();
  });

  it('reports nothing when it was closed already', async () => {
    const { reports, isShown, set } = await setup(row);
    await set({ locked: true });
    await set({ locked: false });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([]);
  });
});

const valued = table.filter(({ choose }) => choose);

describe.each(valued)('a lock and the value: $name, $lock', (row) => {
  it.each([{ hasBlurInRender: false }, { hasBlurInRender: true }])(
    'takes no highlighted value over, blur in the render: $hasBlurInRender',
    async ({ hasBlurInRender }) => {
      const { changes, isShown, openByUser, press, set, loseFocus } = await setup(row, { hasBlurInRender });
      await openByUser();
      await press('{ArrowDown}');
      expect(isShown()).toBe(true);
      await set({ locked: true });
      await loseFocus();
      await set({ locked: false });
      expect(isShown()).toBe(false);
      expect(changes).toEqual([]);
    },
  );
});

// Without this, a wrong name of an output would let the test above pass.
describe.each(valued.filter(({ lock }) => lock === 'disabled'))('the value: $name', (row) => {
  it('is told when the user chooses the highlighted one', async () => {
    const { changes, openByUser, press } = await setup(row);
    await openByUser();
    await press(`{ArrowDown}${row.choose ?? ''}`);
    expect(changes).not.toEqual([]);
  });
});

describe.each(table.filter(({ open }) => open))('a lock and the parent: $name, $lock', (row) => {
  it('reports to a parent that takes the close', async () => {
    const { reports, isShown, set, angularErrors } = await setup(row, {
      open: true,
      answer: takesIt,
    });
    expect(isShown()).toBe(true);
    await set({ locked: true });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    await set({ locked: false });
    expect(isShown()).toBe(false);
    await set({ open: true });
    expect(isShown()).toBe(true);
    expect(reports).toEqual([false]);
    expect(angularErrors()).toEqual([]);
  });

  it.each([
    { how: 'ignores the report', answer: undefined },
    { how: 'always answers true', answer: answersTrue },
  ])('stays closed for a parent that $how, until it passes a changed value', async ({ answer }) => {
    const { reports, isShown, set, angularErrors } = await setup(row, { open: true, answer });
    expect(isShown()).toBe(true);
    await set({ locked: true });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    await set({ locked: false });
    expect(isShown()).toBe(false);
    await set({ open: false });
    await set({ open: true });
    expect(isShown()).toBe(true);
    expect(reports).toEqual([false]);
    expect(angularErrors()).toEqual([]);
  });

  it('closes one that the user opened over a false of the parent', async () => {
    const { reports, isShown, openByUser, set } = await setup(row, { open: false });
    await openByUser();
    expect(isShown()).toBe(true);
    reports.length = 0;
    await set({ locked: true });
    await set({ locked: false });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
  });

  it('reports nothing when the parent closes and locks it in one render', async () => {
    const { reports, isShown, set } = await setup(row, { open: true, answer: takesIt });
    await set({ locked: true, open: false });
    await set({ locked: false });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([]);
  });

  it('opens over a fixed true of the parent with the first press after the lock', async () => {
    const { reports, isShown, openByUser, set } = await setup(row, { open: true });
    await set({ locked: true });
    await set({ locked: false });
    expect(isShown()).toBe(false);
    reports.length = 0;
    await openByUser();
    expect(isShown()).toBe(true);
    expect(reports).toEqual([true]);
  });

  it('reports again in a second lock', async () => {
    const { reports, isShown, set } = await setup(row, { open: false, answer: takesIt });
    for (let round = 0; round < 2; round += 1) {
      await set({ open: true });
      expect(isShown()).toBe(true);
      reports.length = 0;
      await set({ locked: true });
      await set({ locked: false });
      expect(isShown()).toBe(false);
      expect(reports).toEqual([false]);
    }
  });

  it('reports nothing for a lock of the first render, and only the user opens it after that', async () => {
    const { reports, isShown, openByUser, set } = await setup(row, { open: true, isLocked: true });
    expect(isShown()).toBe(false);
    await set({ locked: false });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([]);
    // The parent still says true, but the overlay was closed: the opening is news for the parent.
    await openByUser();
    expect(isShown()).toBe(true);
    expect(reports).toEqual([true]);
    await set({ open: false });
    await set({ open: true });
    expect(isShown()).toBe(true);
    expect(reports).toEqual([true]);
  });
});

// Firefox and WebKit take the focus before the control hears of its fieldset.
describe.each(table.filter(({ lock }) => lock === 'fieldset'))('the blur before the lock is known: $name', (row) => {
  it('reports the close once', async () => {
    const { reports, isShown, openByUser, loseFocus } = await setup(row);
    await openByUser();
    reports.length = 0;
    (document.querySelector('fieldset') ?? expect.fail('Expected a fieldset.')).disabled = true;
    await loseFocus();
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
  });

  it('takes no highlighted value over', async () => {
    const { changes, isShown, openByUser, press, loseFocus } = await setup(row);
    await openByUser();
    await press('{ArrowDown}');
    (document.querySelector('fieldset') ?? expect.fail('Expected a fieldset.')).disabled = true;
    await loseFocus();
    expect(isShown()).toBe(false);
    expect(changes).toEqual([]);
  });

  it.runIf(row.open)('counts as the report of the lock: a later opening is answered at the end', async () => {
    const { reports, isShown, openByUser, loseFocus, set, settle } = await setup(row, { open: false, answer: takesIt });
    await openByUser();
    reports.length = 0;
    const fieldset = document.querySelector('fieldset') ?? expect.fail('Expected a fieldset.');
    fieldset.disabled = true;
    await loseFocus();
    await set({ open: true });
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false]);
    fieldset.disabled = false;
    await settle();
    expect(isShown()).toBe(false);
    expect(reports).toEqual([false, false]);
  });
});

// A plain field, read before the control: a write in the middle of a render would throw NG0100.
@Component({
  imports: [...dateTimeImports, ...CckTooltipImports],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `<p>{{ date }} {{ time }} {{ tip }}</p>
    <cck-date-picker aria-label="Day" [(opened)]="date" [disabled]="locked()" />
    <cck-time-picker aria-label="Time" [(opened)]="time" [disabled]="locked()" />
    <button type="button" cckTooltip="Copy" [(cckTooltipOpen)]="tip" [cckTooltipDisabled]="locked()">Copy</button>`,
})
class PlainHost {
  readonly locked = signal(false);
  date = true;
  time = true;
  tip = true;
}

describe('a lock and a parent with plain fields', () => {
  it('writes false to each bound field and shows it, with no error', async () => {
    const logged = vi.spyOn(console, 'error');
    const { fixture } = await render(PlainHost);
    const text = (): string | undefined => document.querySelector('p')?.textContent;
    expect(text()).toBe('true true true');
    const host = fixture.componentInstance;
    const setLocked = async (isLocked: boolean): Promise<void> => {
      host.locked.set(isLocked);
      fixture.detectChanges();
      await fixture.whenStable();
    };
    await setLocked(true);
    expect(text()).toBe('false false false');
    // A second opening in the same lock is answered when the lock ends.
    host.date = host.time = host.tip = true;
    fixture.changeDetectorRef.markForCheck();
    await fixture.whenStable();
    expect(text()).toBe('true true true');
    await setLocked(false);
    expect(text()).toBe('false false false');
    expect(logged).not.toHaveBeenCalled();
  });
});
