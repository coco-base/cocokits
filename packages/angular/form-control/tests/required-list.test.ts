import { Component, input, model, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { FormField, FormRoot, form, required } from '@angular/forms/signals';
import type { FormValueControl } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import * as entry from '../index';
import { reportRequiredList } from '../required-list';

/** The smallest control that uses the helper: a list model and a `required` input. */
@Component({
  selector: 'test-list',
  template: `
    <button type="button" (click)="pick()">pick</button>
    <button type="button" (click)="empty()">empty</button>
  `,
})
class ListControl implements FormValueControl<readonly string[]> {
  readonly value = model<readonly string[]>([]);
  readonly required = input(false);
  constructor() {
    reportRequiredList(this.value, this.required);
  }
  pick(): void {
    this.value.set(['a']);
  }
  empty(): void {
    this.value.set([]);
  }
}

interface Model {
  readonly files: readonly string[];
}

let sent = 0;

@Component({
  imports: [FormField, FormRoot, ListControl],
  template: `
    <form [formRoot]="f">
      <test-list [formField]="f.files" />
      <button type="submit">send</button>
      <button type="button" (click)="reset()">reset</button>
      <button type="button" (click)="write(['x'])">write</button>
      <button type="button" (click)="write([])">wipe</button>
    </form>
  `,
})
class Host {
  readonly state = signal<Model>({ files: [] });
  readonly f = form(
    this.state,
    (path) => {
      required(path.files);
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
  reset(): void {
    this.f().reset();
  }
  write(files: readonly string[]): void {
    this.state.set({ files });
  }
}

const click = (name: string): Promise<void> => userEvent.click(screen.getByRole('button', { name }));

describe('reportRequiredList', () => {
  it('is exported from the entry point', () => {
    expect(entry.reportRequiredList).toBe(reportRequiredList);
  });

  it('reports one required error while required and empty, and none otherwise', async () => {
    sent = 0;
    const { fixture } = await render(Host);
    const files = fixture.componentInstance.f.files;
    const read = (): [boolean, string[]] => {
      fixture.detectChanges();
      return [
        files().invalid(),
        files()
          .errors()
          .map((error) => error.kind),
      ];
    };
    // First render.
    expect(read()).toEqual([true, ['required']]);
    // Submit while empty: the action does not run.
    await click('send');
    expect(sent).toBe(0);
    // The control writes an item: valid, and a submit runs the action once.
    await click('pick');
    expect(read()).toEqual([false, []]);
    await click('send');
    expect(sent).toBe(1);
    // The control writes [].
    await click('empty');
    expect(read()).toEqual([true, ['required']]);
    // The parent writes an item, then [].
    await click('write');
    expect(read()).toEqual([false, []]);
    await click('wipe');
    expect(read()).toEqual([true, ['required']]);
    // reset() drops the parser errors: the control reports again.
    await click('reset');
    expect(read()).toEqual([true, ['required']]);
    await click('send');
    expect(sent).toBe(1);
  });

  it('reports nothing while required is off', async () => {
    @Component({
      imports: [FormField, ListControl],
      template: `<test-list [formField]="f.files" />`,
    })
    class Plain {
      readonly f = form(signal<Model>({ files: [] }));
    }
    const { fixture } = await render(Plain);
    expect(fixture.componentInstance.f.files().invalid()).toBe(false);
  });

  it('renders and reports nothing with ngModel and outside any form', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    @Component({
      imports: [FormsModule, ListControl],
      template: `<test-list required [(ngModel)]="files" /><test-list required />`,
    })
    class Legacy {
      files: readonly string[] = [];
    }
    const { container } = await render(Legacy);
    expect(container.querySelectorAll('test-list')).toHaveLength(2);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});
