// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { createRef, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { axe } from 'vitest-axe';
import { PROGRESS_NAME_WARNING, progressMeta } from '@cocokits/machines/progress';
import { Progress, type ProgressRootProps } from '../index';
import { Example } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const part = (container: HTMLElement, name: string): HTMLElement => {
  const element = container.querySelector<HTMLElement>(`.cck-progress__${name}`);
  if (!element) throw new Error(`no ${name}`);
  return element;
};
const root = (container: HTMLElement): HTMLElement => {
  const element = container.querySelector<HTMLElement>('.cck-progress');
  if (!element) throw new Error('no root');
  return element;
};
const stateOf = (element: HTMLElement): 'indeterminate' | 'complete' | null => {
  if (element.hasAttribute('data-indeterminate')) return 'indeterminate';
  return element.hasAttribute('data-complete') ? 'complete' : null;
};
const PARTS = ['track', 'indicator', 'label', 'value'] as const;

describe('Progress DOM contract', () => {
  it('renders root > (track > indicator), label, value with classes and the role on the root only', () => {
    const { container } = render(<Example value={42} />);
    const element = root(container);
    expect(element.tagName).toBe('SPAN');
    expect(element.getAttribute('role')).toBe('progressbar');
    expect([...element.children].map((child) => child.className)).toEqual([
      'cck-progress__track',
      'cck-progress__label',
      'cck-progress__value',
    ]);
    expect(part(container, 'track').firstElementChild?.className).toBe('cck-progress__indicator');
    expect(container.querySelectorAll('[role]')).toHaveLength(1);
    expect(part(container, 'value').getAttribute('aria-hidden')).toBe('true');
    expect(progressMeta.roles.root).toBe('progressbar');
  });

  const rows: readonly {
    readonly value: number | null | undefined;
    readonly now: string | null;
    readonly style: string | null;
    readonly text: string | null;
    readonly state: 'indeterminate' | 'complete' | null;
  }[] = [
    { value: undefined, now: null, style: null, text: null, state: 'indeterminate' },
    { value: null, now: null, style: null, text: null, state: 'indeterminate' },
    { value: 0, now: '0', style: '--progress-percent: 0%;', text: '0%', state: null },
    { value: 42, now: '42', style: '--progress-percent: 42%;', text: '42%', state: null },
    { value: 100, now: '100', style: '--progress-percent: 100%;', text: '100%', state: 'complete' },
    { value: 150, now: '100', style: '--progress-percent: 100%;', text: '100%', state: 'complete' },
    { value: -5, now: '0', style: '--progress-percent: 0%;', text: '0%', state: null },
  ];
  it.each(rows)('states for value $value', ({ value, now, style, text, state }) => {
    const { container } = render(<Example value={value} />);
    const element = root(container);
    expect(element.getAttribute('aria-valuemin')).toBe('0');
    expect(element.getAttribute('aria-valuemax')).toBe('100');
    expect(element.getAttribute('aria-valuenow')).toBe(now);
    expect(element.getAttribute('aria-valuetext')).toBe(text);
    expect(element.getAttribute('style')).toBe(style);
    expect(part(container, 'value').textContent).toBe(text ?? '');
    for (const el of [element, ...PARTS.map((name) => part(container, name))]) {
      expect(stateOf(el)).toBe(state);
    }
  });

  it('renders the children of the Indicator inside it', () => {
    const { container } = render(
      <Progress.Root value={1} aria-label="Upload">
        <Progress.Track>
          <Progress.Indicator>
            <i />
          </Progress.Indicator>
        </Progress.Track>
      </Progress.Root>,
    );
    expect(part(container, 'indicator').firstElementChild?.tagName).toBe('I');
  });

  it('writes the percent of min to max with at most three decimals', () => {
    const { container, rerender } = render(<Example value={30} min={20} max={60} />);
    expect(root(container).getAttribute('style')).toBe('--progress-percent: 25%;');
    rerender(<Example value={1} min={0} max={3} />);
    expect(root(container).getAttribute('style')).toBe('--progress-percent: 33.333%;');
  });

  it('keeps the author style beside the variable and refuses to replace the five attributes', () => {
    const props = {
      style: { color: 'red' },
      role: 'meter',
      'aria-valuenow': 1,
      'aria-valuetext': 'x',
      'aria-valuemin': 5,
      'aria-valuemax': 6,
    } as unknown as ProgressRootProps;
    const { container } = render(<Example value={42} {...props} />);
    const element = root(container);
    expect(element.getAttribute('style')).toContain('--progress-percent: 42%');
    expect(element.getAttribute('style')).toContain('color: red');
    expect(element.getAttribute('role')).toBe('progressbar');
    expect(element.getAttribute('aria-valuenow')).toBe('42');
    expect(element.getAttribute('aria-valuetext')).toBe('42%');
    expect(element.getAttribute('aria-valuemin')).toBe('0');
    expect(element.getAttribute('aria-valuemax')).toBe('100');
  });

  it('warns once for a value that is no number and for a bad range', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { container, rerender } = render(<Example value={Number.NaN} />);
    expect(root(container).hasAttribute('aria-valuenow')).toBe(false);
    rerender(<Example value={Number.NaN} />);
    expect(warn.mock.calls.filter(([m]) => String(m).includes('not a finite number'))).toHaveLength(1);
    rerender(<Example value={5} min={10} max={2} />);
    expect(root(container).getAttribute('aria-valuemax')).toBe('110');
    expect(warn.mock.calls.filter(([m]) => String(m).includes('min below max'))).toHaveLength(1);
  });
});

describe('Progress name', () => {
  it('points at the Label by default and at nothing named by aria-label', () => {
    const { container, rerender } = render(<Example id="p" value={1} />);
    expect(root(container).getAttribute('aria-labelledby')).toBe('p-label');
    expect(part(container, 'label').id).toBe('p-label');
    expect(screen.getByRole('progressbar', { name: 'Upload' })).toBe(root(container));
    rerender(<Example id="p" value={1} aria-label="Storage" />);
    expect(root(container).getAttribute('aria-label')).toBe('Storage');
    expect(root(container).hasAttribute('aria-labelledby')).toBe(false);
    rerender(<Example id="p" value={1} aria-labelledby="h1" />);
    expect(root(container).getAttribute('aria-labelledby')).toBe('h1');
  });

  const nameWarnings = (warn: MockInstance<(...args: unknown[]) => void>): number =>
    warn.mock.calls.filter(([message]) => String(message).includes('no accessible name')).length;

  async function frame(): Promise<void> {
    await act(async () => {
      await new Promise((resolve) => requestAnimationFrame(resolve));
    });
  }

  it('warns once, one frame after mount, when nothing names it', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(
      <Progress.Root value={1}>
        <Progress.Track />
      </Progress.Root>,
    );
    await frame();
    expect(nameWarnings(warn)).toBe(1);
    expect(warn).toHaveBeenCalledWith(PROGRESS_NAME_WARNING);
  });

  it('never warns for a Label, aria-label, aria-labelledby to a heading or aria-hidden', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    render(
      <>
        <Example value={1} />
        <Progress.Root value={1} aria-label="Storage" />
        <h2 id="h1">Heading</h2>
        <Progress.Root value={1} aria-labelledby="h1" />
        <Progress.Root aria-hidden="true" />
      </>,
    );
    await frame();
    expect(nameWarnings(warn)).toBe(0);
  });
});

describe('Progress Value part', () => {
  it('follows a value change, and the author content replaces it without touching aria-valuetext', () => {
    const { container, rerender } = render(<Example value={20} />);
    expect(part(container, 'value').textContent).toBe('20%');
    rerender(<Example value={60} />);
    expect(part(container, 'value').textContent).toBe('60%');
    rerender(
      <Progress.Root value={60} aria-label="Files">
        <Progress.Value>6 of 10 files</Progress.Value>
      </Progress.Root>,
    );
    expect(part(container, 'value').textContent).toBe('6 of 10 files');
    expect(root(container).getAttribute('aria-valuetext')).toBe('60%');
  });

  it('uses getValueLabel for both the text and aria-valuetext', () => {
    const { container } = render(
      <Example value={3} max={5} getValueLabel={(v, m) => `Step ${String(v)} of ${String(m)}`} />,
    );
    expect(part(container, 'value').textContent).toBe('Step 3 of 5');
    expect(root(container).getAttribute('aria-valuetext')).toBe('Step 3 of 5');
  });
});

describe('Progress render and ref', () => {
  it('lets every part render another element and gives the element through ref', () => {
    const refs = {
      track: createRef<HTMLElement>(),
      indicator: createRef<HTMLElement>(),
      label: createRef<HTMLElement>(),
      value: createRef<HTMLElement>(),
    };
    const rootRef = createRef<HTMLElement>();
    const { container } = render(
      <Progress.Root value={42} aria-label="x" ref={rootRef} render={<div data-own="root" />}>
        <Progress.Track ref={refs.track} render={<div />}>
          <Progress.Indicator ref={refs.indicator} render={<i />} />
        </Progress.Track>
        <Progress.Label ref={refs.label} render={<b />}>
          L
        </Progress.Label>
        <Progress.Value ref={refs.value} render={(props) => <em {...props} />} />
      </Progress.Root>,
    );
    const element = container.firstElementChild;
    expect(element?.tagName).toBe('DIV');
    expect(element?.getAttribute('role')).toBe('progressbar');
    expect(element?.getAttribute('data-own')).toBe('root');
    expect(rootRef.current).toBe(element);
    expect(refs.track.current?.tagName).toBe('DIV');
    expect(refs.indicator.current?.tagName).toBe('I');
    expect(refs.label.current?.tagName).toBe('B');
    expect(refs.value.current?.tagName).toBe('EM');
    expect(refs.value.current?.textContent).toBe('42%');
    expect(refs.indicator.current?.className).toBe('cck-progress__indicator');
  });

  it('throws a clear error for a part outside the Root', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Progress.Track />)).toThrow('<Progress.Track> must be placed within <Progress.Root>');
  });
});

describe('Progress accessibility', () => {
  it('has no axe violation, determinate or not', async () => {
    const App = (): ReactElement => (
      <>
        <Example value={42} />
        <Example />
      </>
    );
    const { container } = render(<App />);
    expect((await axe(container)).violations).toEqual([]);
  });
});
