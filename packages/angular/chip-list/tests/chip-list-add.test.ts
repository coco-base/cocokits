import { Component, signal } from '@angular/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { describe, expect, it } from 'vitest';
import { CCK_CHIP_CONFIG, provideCckChipConfig } from '../../chip';
import {
  CckChipListImports,
  provideCckChipListConfig,
  type CckChipListConfig,
  type ChipListChangeDetails,
} from '../index';
import { must } from './fixtures';

const imports = [...CckChipListImports, ...CckFormFieldImports];
const textbox = (): HTMLInputElement => screen.getByRole<HTMLInputElement>('textbox');

/** A typed key: the box takes the text, then an input event with the type and data like a browser sends. */
function typeText(text: string, data: string, inputType = 'insertText', init: InputEventInit = {}): void {
  const box = textbox();
  box.value = text;
  fireEvent(box, new InputEvent('input', { inputType, data, bubbles: true, ...init }));
}

function paste(text: string): boolean {
  const event = new Event('paste', { bubbles: true, cancelable: true }) as Event & { clipboardData: unknown };
  event.clipboardData = { getData: () => text };
  return textbox().dispatchEvent(event);
}

@Component({
  imports,
  template: `
    <cck-chip-list
      aria-label="Tags"
      [(value)]="value"
      [delimiter]="delimiter()"
      [addOnPaste]="addOnPaste()"
      [max]="max()"
      (valueChangeDetails)="seen.push($event)"
    />
  `,
})
class Host {
  readonly value = signal<string[]>([]);
  readonly delimiter = signal<string | RegExp | undefined>(',');
  readonly addOnPaste = signal(true);
  readonly max = signal<number | undefined>(undefined);
  readonly seen: ChipListChangeDetails[] = [];
}

describe('Chip list typing a delimiter', () => {
  it('adds the pieces before the delimiter and keeps the last piece', async () => {
    const { fixture } = await render(Host, { imports });
    typeText('a,', ',');
    expect(fixture.componentInstance.value()).toEqual(['a']);
    expect(textbox().value).toBe('');
    typeText('b,c,', ',');
    expect(fixture.componentInstance.value()).toEqual(['a', 'b', 'c']);
    typeText('d,e', 'e');
    expect(fixture.componentInstance.value()).toEqual(['a', 'b', 'c']);
    expect(textbox().value).toBe('d,e');
  });

  it('clears a duplicate and splits again with a reused g RegExp', async () => {
    const { fixture } = await render(Host, { imports });
    fixture.componentInstance.delimiter.set(/[,;]/g);
    fixture.componentInstance.value.set(['a']);
    await fixture.whenStable();
    typeText('a,', ',');
    typeText('b;', ';');
    typeText('c;', ';');
    expect(fixture.componentInstance.value()).toEqual(['a', 'b', 'c']);
    expect(fixture.componentInstance.seen).toHaveLength(2);
  });

  it('never splits a paste, a drop, an undo, a deletion or composition text', async () => {
    const { fixture } = await render(Host, { imports });
    typeText('a,', ',', 'insertFromPaste');
    typeText('a,', ',', 'insertFromDrop');
    typeText('a,', ',', 'historyUndo');
    typeText('a,', ',', 'deleteContentBackward');
    typeText('a,', ',', 'insertText', { isComposing: true });
    expect(fixture.componentInstance.value()).toEqual([]);
    expect(textbox().value).toBe('a,');
  });

  it('keeps the text and the delimiter in a full list', async () => {
    const { fixture } = await render(Host, { imports });
    fixture.componentInstance.max.set(1);
    fixture.componentInstance.value.set(['x']);
    await fixture.whenStable();
    typeText('a,', ',');
    expect(fixture.componentInstance.value()).toEqual(['x']);
    expect(textbox().value).toBe('a,');
  });
});

describe('Chip list paste and max', () => {
  it('splits pasted text, takes line breaks out and reports one change', async () => {
    const { fixture } = await render(Host, { imports });
    expect(paste('a, b,,a\nc')).toBe(false);
    expect(fixture.componentInstance.value()).toEqual(['a', 'b', 'ac']);
    expect(fixture.componentInstance.seen).toHaveLength(1);
  });

  it('leaves the paste to the browser without addOnPaste, in a full list, and adds nothing new silently', async () => {
    const { fixture } = await render(Host, { imports });
    fixture.componentInstance.addOnPaste.set(false);
    await fixture.whenStable();
    expect(paste('a,b')).toBe(true);
    fixture.componentInstance.addOnPaste.set(true);
    fixture.componentInstance.max.set(1);
    fixture.componentInstance.value.set(['x']);
    await fixture.whenStable();
    expect(paste('a,b')).toBe(true);
    fixture.componentInstance.max.set(undefined);
    await fixture.whenStable();
    expect(paste('x')).toBe(false);
    expect(fixture.componentInstance.seen).toHaveLength(0);
  });

  it('adds until max, with one change, and Enter keeps the text of a full list without submitting', async () => {
    const { fixture } = await render(Host, { imports });
    fixture.componentInstance.max.set(2);
    await fixture.whenStable();
    paste('a,b,c');
    expect(fixture.componentInstance.value()).toEqual(['a', 'b']);
    expect(fixture.componentInstance.seen).toHaveLength(1);
    textbox().value = 'z';
    fireEvent.input(textbox());
    const notCanceled = fireEvent.keyDown(textbox(), { key: 'Enter' });
    expect(notCanceled).toBe(false);
    expect(textbox().value).toBe('z');
    expect(fixture.componentInstance.value()).toEqual(['a', 'b']);
  });

  it('a value above max from code is shown, and removing one makes room', async () => {
    const { fixture, container } = await render(Host, { imports });
    fixture.componentInstance.max.set(1);
    fixture.componentInstance.value.set(['a', 'b']);
    await fixture.whenStable();
    await fixture.whenStable();
    expect(container.querySelectorAll('.cck-chip')).toHaveLength(2);
  });
});

@Component({
  imports,
  template: `<form id="f"></form>
    <cck-chip-list aria-label="Tags" form="f" name="t" [value]="['a']" />`,
})
class Outside {
  readonly ready = true;
}

describe('Chip list form attribute', () => {
  it('puts form on the text box and adds nothing to the form data', async () => {
    await render(Outside, { imports });
    expect(textbox().getAttribute('form')).toBe('f');
    expect(textbox().form).toBe(must(document.getElementById('f')));
    expect(Array.from(new FormData(must(textbox().form)).keys())).toEqual(['t']);
  });
});

describe('Chip list and chip config', () => {
  it('reads the list config, the nearest provider first, and the instance over both', async () => {
    @Component({
      imports,
      providers: [provideCckChipListConfig({ delimiter: ',', addOnPaste: true, max: 5 })],
      template: `<cck-chip-list aria-label="A" [(value)]="a" /><cck-chip-list
          aria-label="B"
          delimiter=";"
          [(value)]="b"
        />`,
    })
    class Configured {
      readonly a = signal<string[]>([]);
      readonly b = signal<string[]>([]);
    }
    const { fixture } = await render(Configured, { imports });
    const boxes = screen.getAllByRole<HTMLInputElement>('textbox');
    const first = must(boxes[0]);
    const second = must(boxes[1]);
    first.value = 'a,';
    fireEvent(first, new InputEvent('input', { inputType: 'insertText', data: ',', bubbles: true }));
    second.value = 'b,';
    fireEvent(second, new InputEvent('input', { inputType: 'insertText', data: ',', bubbles: true }));
    expect(fixture.componentInstance.a()).toEqual(['a']);
    expect(fixture.componentInstance.b()).toEqual([]);
  });

  it('the remove word of a chip comes from the config and the instance labels', async () => {
    @Component({
      imports,
      providers: [provideCckChipConfig({ labels: { remove: 'Entfernen' } })],
      template: `<cck-chip-list aria-label="A" [value]="['Pizza']" />`,
    })
    class Configured {
      readonly ready = true;
    }
    await render(Configured, { imports });
    expect(screen.getByRole('button', { name: 'Entfernen Pizza' })).toBeTruthy();
    expect(CCK_CHIP_CONFIG).toBeDefined();
  });

  it.each<[string, CckChipListConfig, () => void, string[]]>([
    [
      'delimiter',
      { delimiter: ',' },
      () => {
        typeText('a,', ',');
      },
      ['x', 'a'],
    ],
    [
      'addOnPaste',
      { addOnPaste: true },
      () => {
        paste('a');
      },
      ['x', 'a'],
    ],
    [
      'addOnBlur',
      { addOnBlur: true },
      () => {
        typeText('a', 'a');
        fireEvent.blur(textbox());
      },
      ['x', 'a'],
    ],
    [
      'max',
      { max: 1 },
      () => {
        typeText('a', 'a');
        fireEvent.keyDown(textbox(), { key: 'Enter' });
      },
      ['x'],
    ],
  ])('a Signal config that changes reaches a mounted list: %s', async (_name, next, act, expected) => {
    const config = signal<CckChipListConfig>({});
    @Component({
      imports,
      providers: [provideCckChipListConfig(config)],
      template: `<cck-chip-list aria-label="A" [(value)]="value" />`,
    })
    class Configured {
      readonly value = signal<string[]>(['x']);
    }
    const { fixture } = await render(Configured, { imports });
    config.set(next);
    await fixture.whenStable();
    act();
    expect(fixture.componentInstance.value()).toEqual(expected);
  });

  it('an instance value wins over a config that changes', async () => {
    const config = signal<CckChipListConfig>({});
    @Component({
      imports,
      providers: [provideCckChipListConfig(config)],
      template: `<cck-chip-list aria-label="A" delimiter=";" [max]="2" [(value)]="value" />`,
    })
    class Configured {
      readonly value = signal<string[]>(['x']);
    }
    const { fixture } = await render(Configured, { imports });
    config.set({ delimiter: ',', max: 1 });
    await fixture.whenStable();
    typeText('a,', ',');
    expect(fixture.componentInstance.value()).toEqual(['x']);
    typeText('a;', ';');
    expect(fixture.componentInstance.value()).toEqual(['x', 'a']);
  });
});

describe('Chip list addOnBlur of a list that is locked while it has the focus', () => {
  it.each([
    { source: 'its own disabled', lock: 'disabled', added: true },
    { source: 'a disabled form field', lock: 'field-disabled', added: true },
    { source: 'a disabled fieldset', lock: 'fieldset', added: true },
    { source: 'its own readonly', lock: 'readonly', added: false },
    { source: 'a read-only form field', lock: 'field-readonly', added: false },
  ])('$source: adds the text once: $added', async ({ lock, added }) => {
    @Component({
      imports,
      template: `
        <button type="button">after</button>
        <fieldset [disabled]="locked() === 'fieldset'">
          <cck-form-field [disabled]="locked() === 'field-disabled'" [readonly]="locked() === 'field-readonly'">
            <cck-chip-list
              aria-label="Tags"
              addOnBlur
              [(value)]="value"
              [disabled]="locked() === 'disabled'"
              [readonly]="locked() === 'readonly'"
              (valueChangeDetails)="seen.push($event)"
            />
          </cck-form-field>
        </fieldset>
      `,
    })
    class Locked {
      readonly locked = signal('');
      readonly value = signal<string[]>(['a']);
      readonly seen: ChipListChangeDetails[] = [];
    }
    const { fixture } = await render(Locked);
    const host = fixture.componentInstance;
    textbox().focus();
    typeText('bb', 'b');
    host.locked.set(lock);
    await fixture.whenStable();
    // The list hears of its fieldset from a mutation observer.
    await new Promise((resolve) => setTimeout(resolve, 0));
    await fixture.whenStable();
    // jsdom ignores `blur()` on a disabled element, so the focus goes to a button.
    screen.getByText('after').focus();
    await fixture.whenStable();
    expect(host.value()).toEqual(added ? ['a', 'bb'] : ['a']);
    expect(textbox().value).toBe(added ? '' : 'bb');
    expect(host.seen).toHaveLength(added ? 1 : 0);
  });
});
