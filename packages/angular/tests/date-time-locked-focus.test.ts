import { Renderer2, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { dateTimeControls, dateTimeImports, rootOf, segments, segmentTexts } from './date-time-controls';
import type { DateTimeControl } from './date-time-controls';
import { stubOverlayApis } from './overlay-stubs';

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
});

type Source = 'own' | 'field' | 'fieldset';
const sources: readonly Source[] = ['own', 'field', 'fieldset'];

const outside = (): HTMLElement => screen.getByRole('button', { name: 'Outside' });
const fieldset = (): HTMLFieldSetElement => document.querySelector('fieldset') ?? expect.fail('Expected a fieldset.');

/** Renders the control in a Form field in a fieldset, and writes each report into a log. */
async function setup(control: DateTimeControl, attrs = '', props: Record<string, unknown> = {}) {
  const log: string[] = [];
  const locks = { own: signal(false), field: signal(false), fieldset: signal(false) };
  const readonly = signal(false);
  const { fixture } = await render(
    `<fieldset [disabled]="locks.fieldset()"><cck-form-field [disabled]="locks.field()">
        <${control.tag} aria-label="When" [value]="v" [disabled]="locks.own()" [readonly]="readonly()"
          (focus)="log.push('focus')" (blur)="log.push('blur')" (touch)="log.push('touch')" ${attrs.includes('locale') ? '' : 'locale="en-US"'} ${attrs} />
      </cck-form-field></fieldset>
      <button type="button">Outside</button>`,
    {
      imports: [...dateTimeImports, ...CckFormFieldImports],
      componentProperties: { v: control.make(), locks, readonly, log, ...props },
    },
  );
  /** Stops the focus events before the page hears them. It returns a function that lets them pass again. */
  const mute = (): (() => void) => {
    const renderer = fixture.debugElement.injector.get(Renderer2);
    const stops = ['focusin', 'focusout'].map((type) =>
      renderer.listen(
        'window',
        type,
        (event: Event) => {
          event.stopImmediatePropagation();
        },
        { capture: true },
      ),
    );
    return () => {
      for (const stop of stops) stop();
    };
  };
  /** What a browser does to a focused element that is disabled: the focus goes to the page, and one event tells it. */
  const loseFocus = (): void => {
    const lost = document.activeElement;
    const unmute = mute();
    outside().focus();
    outside().blur();
    unmute();
    expect(document.activeElement).toBe(document.body);
    lost?.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true, relatedTarget: null }));
  };
  /** The control hears of its fieldset from a mutation observer, and a popup closes in the next frames. */
  const settle = async (): Promise<void> => {
    await fixture.whenStable();
    await new Promise((resolve) => {
      requestAnimationFrame(() => {
        setTimeout(resolve, 20);
      });
    });
    await fixture.whenStable();
  };
  const lock = async (source: Source, isLocked: boolean): Promise<void> => {
    locks[source].set(isLocked);
    await settle();
  };
  const facts = (): unknown => {
    const root = rootOf(control);
    return { focused: root.hasAttribute('data-focused'), touched: root.hasAttribute('data-touched') };
  };
  const trigger = (): HTMLElement => rootOf(control).querySelector('button') ?? expect.fail('Expected a trigger.');
  await settle();
  return { log, lock, readonly, settle, facts, trigger, mute, loseFocus, user: userEvent.setup() };
}

const left = { focused: false, touched: true };
const visited = { focused: true, touched: false };

describe.each(dateTimeControls)('$tag: a lock while a segment has the focus', (control) => {
  describe.each(sources)('disabled by %s', (source) => {
    it('reports one blur, is touched and shows the value over half-typed digits', async () => {
      const { log, lock, settle, facts, user, loseFocus } = await setup(control);
      const before = segmentTexts();
      segments()[0].focus();
      await user.keyboard('{Backspace}');
      expect(segmentTexts()).not.toEqual(before);
      await lock(source, true);
      expect(facts()).toEqual({ focused: false, touched: false });
      expect(log).toEqual(['focus']);
      loseFocus();
      await settle();
      expect(facts()).toEqual(left);
      expect(log).toEqual(['focus', 'touch', 'blur']);
      expect(segmentTexts()).toEqual(before);
    });

    it('goes on with the visit when it is enabled before the browser took the focus', async () => {
      const { log, lock, settle, facts } = await setup(control);
      segments()[0].focus();
      await lock(source, true);
      await lock(source, false);
      expect(facts()).toEqual(visited);
      expect(log).toEqual(['focus']);
      outside().focus();
      await settle();
      expect(facts()).toEqual(left);
      expect(log).toEqual(['focus', 'touch', 'blur']);
    });

    it('shows no focus when it is enabled after the focus was lost, and reports the next focus', async () => {
      const { log, lock, settle, facts, loseFocus } = await setup(control);
      segments()[0].focus();
      await lock(source, true);
      loseFocus();
      await settle();
      await lock(source, false);
      expect(facts()).toEqual(left);
      segments()[0].focus();
      await settle();
      expect(facts()).toEqual({ focused: true, touched: true });
      expect(log).toEqual(['focus', 'touch', 'blur', 'focus']);
    });

    it('ends the visit once when the window had lost the focus and no event told the loss', async () => {
      const { log, lock, settle, facts, mute } = await setup(control);
      const segment = segments()[0];
      segment.focus();
      // The window loses the focus: the segment reports its blur and stays the active element.
      segment.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true, relatedTarget: null }));
      await settle();
      expect(log).toEqual(['focus']);
      await lock(source, true);
      const unmute = mute();
      outside().focus();
      outside().blur();
      unmute();
      await settle();
      await lock(source, false);
      expect(facts()).toEqual(left);
      expect(log).toEqual(['focus', 'touch', 'blur']);
      segments()[0].focus();
      await settle();
      expect(log).toEqual(['focus', 'touch', 'blur', 'focus']);
    });
  });

  it('keeps no focus after a fieldset that is disabled and enabled in one tick', async () => {
    const { log, settle, facts, loseFocus } = await setup(control);
    segments()[0].focus();
    await settle();
    fieldset().disabled = true;
    loseFocus();
    fieldset().disabled = false;
    await settle();
    expect(facts()).toEqual(left);
    expect(log).toEqual(['focus', 'touch', 'blur']);
  });

  it('keeps the focus and reports nothing when it becomes read-only', async () => {
    const { log, readonly, settle, facts } = await setup(control);
    segments()[0].focus();
    readonly.set(true);
    await settle();
    expect(document.activeElement).toBe(segments()[0]);
    expect(facts()).toEqual(visited);
    expect(log).toEqual(['focus']);
  });
});

const pickers = dateTimeControls.filter(({ tag }) => tag.endsWith('picker'));

describe.each(pickers)('$tag: a lock while the trigger has the focus', (control) => {
  it.each(sources)('reports one blur when it is disabled by %s', async (source) => {
    const { log, lock, settle, facts, trigger, loseFocus } = await setup(control);
    trigger().focus();
    await lock(source, true);
    expect(log).toEqual(['focus']);
    loseFocus();
    await settle();
    expect(facts()).toEqual(left);
    await lock(source, false);
    expect(facts()).toEqual(left);
    expect(log).toEqual(['focus', 'touch', 'blur']);
    trigger().focus();
    expect(log.at(-1)).toBe('focus');
  });
});

describe('cck-date-range-picker: a lock while the draft has only one end', () => {
  it.each(sources)('shows the value again when it is disabled by %s', async (source) => {
    const { log, lock, settle, user, loseFocus } = await setup(dateTimeControls[3]);
    const before = segmentTexts();
    segments()[0].focus();
    await user.keyboard('{Backspace}{ArrowRight}{Backspace}{ArrowRight}{Backspace>4/}');
    expect(segmentTexts().slice(0, 3)).toEqual(['mm', 'dd', 'yyyy']);
    await lock(source, true);
    loseFocus();
    await settle();
    expect(segmentTexts()).toEqual(before);
    expect(log).toEqual(['focus', 'touch', 'blur']);
  });
});

describe('cck-time-picker: a lock while the list is open', () => {
  const places = ['the trigger', 'a segment'] as const;

  /** Opens the list, puts the focus on the place and forgets the reports of the opening. */
  const openList = async (place: (typeof places)[number]) => {
    const view = await setup(dateTimeControls[4], `(openedChange)="log.push('open ' + $event)"`);
    await view.user.click(view.trigger());
    await screen.findByRole('listbox');
    if (place === 'a segment') segments()[0].focus();
    await view.settle();
    expect(view.log).toEqual(['focus', 'open true']);
    view.log.length = 0;
    return view;
  };

  describe.each(places)('with the focus on %s', (place) => {
    it.each(sources)('closes with one report and one blur when it is disabled by %s', async (source) => {
      const { log, lock, settle, facts, loseFocus } = await openList(place);
      await lock(source, true);
      loseFocus();
      await settle();
      expect(screen.queryByRole('listbox')).toBeNull();
      expect(log).toEqual(['open false', 'touch', 'blur']);
      expect(facts()).toEqual(left);
    });

    it('closes with one report when the fieldset takes the focus at once', async () => {
      const { log, settle, facts, loseFocus } = await openList(place);
      fieldset().disabled = true;
      loseFocus();
      await settle();
      expect(screen.queryByRole('listbox')).toBeNull();
      expect(log).toEqual(['touch', 'open false', 'blur']);
      expect(facts()).toEqual(left);
    });
  });
});

describe.each([
  { control: dateTimeControls[0], attrs: '[locale]="locale()"', index: 0 },
  { control: dateTimeControls[1], attrs: '[granularity]="granularity()"', index: 2 },
  { control: dateTimeControls[4], attrs: '[granularity]="granularity()"', index: 2 },
])('$control.tag: a removed segment that had the focus', ({ control, attrs, index }) => {
  it('reports no blur, is not touched, and the next focus is reported once', async () => {
    const [locale, granularity] = [signal('en-US'), signal('second')];
    const { log, settle, facts, mute } = await setup(control, attrs, { locale, granularity });
    segments()[index].focus();
    // A browser may send no event for a removed element.
    const unmute = mute();
    locale.set('de-DE');
    granularity.set('minute');
    await settle();
    unmute();
    expect(document.activeElement).toBe(document.body);
    expect(facts()).toEqual({ focused: false, touched: false });
    expect(log).toEqual(['focus']);
    segments()[0].focus();
    await settle();
    expect(facts()).toEqual(visited);
    expect(log).toEqual(['focus', 'focus']);
  });
});
