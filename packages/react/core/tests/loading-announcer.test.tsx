// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { useRef, type ReactElement } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useLoadingAnnouncer } from '../src/index';
import { wrappers } from './helpers';

interface CityProps {
  readonly loading: boolean;
  readonly description?: string;
  readonly text?: string;
  readonly name?: string | undefined;
  readonly delay?: number | undefined;
  readonly id?: string;
  /** Whether the input is rendered; the component with the hook stays. */
  readonly input?: boolean;
}

/** A labelled input that wires the hook as a control does, with a new `announcement` in every render. */
function City({
  loading,
  description = 'Loading…',
  text = 'loading',
  name,
  delay,
  id = 'city-loading',
  input = true,
}: CityProps): ReactElement {
  const ref = useRef<HTMLInputElement>(null);
  const described = useLoadingAnnouncer({
    ref,
    loading,
    descriptionId: id,
    description,
    announcement: (control) => `${control}: ${text}`,
    name,
    delay,
  });
  return (
    <>
      <label htmlFor="city">City</label>
      {input ? (
        <input
          id="city"
          ref={ref}
          aria-busy={loading || undefined}
          aria-describedby={described ? `hint ${id}` : 'hint'}
        />
      ) : null}
      <button>Other</button>
    </>
  );
}

const FRAME = 16;
/** What React or the code printed as an error or a warning. */
let printed = vi.fn();
const city = (): HTMLElement => screen.getByLabelText('City');
const describedBy = (): string | null => city().getAttribute('aria-describedby');
const description = (id = 'city-loading'): HTMLElement | null => document.getElementById(id);
const regions = (): Element[] => Array.from(document.querySelectorAll('[aria-live]'));
const spoken = (): (string | null)[] => regions().map((region) => region.textContent);

function wait(ms: number): void {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

function focus(element: HTMLElement): void {
  act(() => {
    element.focus();
  });
}

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

beforeEach(() => {
  vi.useFakeTimers();
  printed = vi.fn();
  vi.spyOn(console, 'error').mockImplementation(printed);
  vi.spyOn(console, 'warn').mockImplementation(printed);
});

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
  vi.useRealTimers();
  expect(printed).not.toHaveBeenCalled();
});

describe.each(wrappers)('useLoadingAnnouncer ($name)', ({ wrap }) => {
  it('hydrates server markup without a description id, and describes the control after mount', () => {
    const node = wrap(<City loading />);
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(node);
    expect(describedBy()).toBe('hint');
    expect(city().getAttribute('aria-busy')).toBe('true');
    expect(description()).toBeNull();
    expect(regions()).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);

    let root: Root | undefined;
    act(() => {
      root = hydrateRoot(container, node);
    });
    expect(describedBy()).toBe('hint city-loading');
    expect(document.querySelectorAll('#city-loading')).toHaveLength(1);
    expect(description()?.textContent).toBe('Loading…');
    expect(spoken()).toEqual(['']);
    act(() => {
      root?.unmount();
    });
  });

  it('describes the control only while it is loading', () => {
    const view = render(wrap(<City loading={false} />));
    expect(describedBy()).toBe('hint');
    expect(description()).toBeNull();
    expect(regions()).toEqual([]);
    view.rerender(wrap(<City loading />));
    expect(describedBy()).toBe('hint city-loading');
    expect(description()).not.toBeNull();
    view.rerender(wrap(<City loading={false} />));
    expect(describedBy()).toBe('hint');
    expect(description()).toBeNull();
  });

  it('says the name once after 1000 ms while the focus is in the control', () => {
    render(wrap(<City loading />));
    focus(city());
    wait(999);
    expect(spoken()).toEqual(['']);
    wait(1 + FRAME);
    expect(spoken()).toEqual(['City: loading']);
    wait(1000);
    expect(spoken()).toEqual(['']);
    wait(5000);
    expect(spoken()).toEqual(['']);
  });

  it('says nothing when the focus is elsewhere', () => {
    render(wrap(<City loading />));
    focus(screen.getByRole('button', { name: 'Other' }));
    wait(1000 + FRAME);
    expect(spoken()).toEqual(['']);
  });

  it('says nothing when loading ends before 1000 ms', () => {
    const view = render(wrap(<City loading />));
    focus(city());
    wait(900);
    view.rerender(wrap(<City loading={false} />));
    wait(1000 + FRAME);
    expect(spoken()).toEqual(['']);
  });

  it('does not start the delay again in a new render, and reads the texts of the latest one', () => {
    const view = render(wrap(<City loading />));
    focus(city());
    wait(600);
    view.rerender(wrap(<City loading description="Lädt…" text="lädt" />));
    expect(description()?.textContent).toBe('Lädt…');
    expect(document.querySelectorAll('#city-loading')).toHaveLength(1);
    wait(400 + FRAME);
    expect(spoken()).toEqual(['City: lädt']);
  });

  it('says the given name, also when it comes after loading started', () => {
    const view = render(wrap(<City loading />));
    focus(city());
    view.rerender(wrap(<City loading name="Town" />));
    wait(1000 + FRAME);
    expect(spoken()).toEqual(['Town: loading']);
  });

  it('waits for the given delay', () => {
    render(wrap(<City loading delay={300} />));
    focus(city());
    wait(299);
    expect(spoken()).toEqual(['']);
    wait(1 + FRAME);
    expect(spoken()).toEqual(['City: loading']);
  });

  it('returns false while the description has no text', () => {
    const view = render(wrap(<City loading description="" />));
    expect(describedBy()).toBe('hint');
    expect(description()).toBeNull();
    view.rerender(wrap(<City loading />));
    expect(describedBy()).toBe('hint city-loading');
  });

  it('describes a control that is rendered after loading started', () => {
    const view = render(wrap(<City loading input={false} />));
    expect(description()).toBeNull();
    view.rerender(wrap(<City loading />));
    expect(describedBy()).toBe('hint city-loading');
    expect(description()).not.toBeNull();
  });

  it('follows a new description id', () => {
    const view = render(wrap(<City loading />));
    view.rerender(wrap(<City loading id="other-loading" />));
    expect(describedBy()).toBe('hint other-loading');
    expect(description('other-loading')?.textContent).toBe('Loading…');
    expect(description()).toBeNull();
  });

  it('returns false when loading ends in the render that has a new description id', () => {
    const view = render(wrap(<City loading />));
    view.rerender(wrap(<City loading={false} id="other-loading" />));
    expect(describedBy()).toBe('hint');
  });

  it('removes the description, the region and the timers on unmount', () => {
    const view = render(wrap(<City loading />));
    focus(city());
    wait(FRAME);
    expect(regions()).toHaveLength(1);
    view.unmount();
    expect(description()).toBeNull();
    expect(regions()).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
  });
});
