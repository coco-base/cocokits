// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/vue';
import { defineComponent, h, nextTick, ref, useTemplateRef, type ComponentPublicInstance } from 'vue';
import { afterEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { axe } from 'vitest-axe';
import { PROGRESS_NAME_WARNING, progressMeta } from '@cocokits/machines/progress';
import { useUnnamedWarning } from '../../internal/use-unnamed-warning';
import { ProgressIndicator, ProgressLabel, ProgressRoot, ProgressTrack, ProgressValue } from '../index';
import { example, mountView, partOf, rootOf } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const PARTS = ['track', 'indicator', 'label', 'value'] as const;
const stateOf = (element: HTMLElement): 'indeterminate' | 'complete' | null => {
  if (element.hasAttribute('data-indeterminate')) return 'indeterminate';
  return element.hasAttribute('data-complete') ? 'complete' : null;
};

describe('Progress DOM contract', () => {
  it('renders root > (track > indicator), label, value with the role on the root only', () => {
    const { container } = mountView(() => example({ value: 42 }));
    const element = rootOf(container);
    expect(element.tagName).toBe('SPAN');
    expect(element.getAttribute('role')).toBe('progressbar');
    expect([...element.children].map((child) => child.className)).toEqual([
      'cck-progress__track',
      'cck-progress__label',
      'cck-progress__value',
    ]);
    expect(partOf(container, 'track').firstElementChild?.className).toBe('cck-progress__indicator');
    expect(container.querySelectorAll('[role]')).toHaveLength(1);
    expect(partOf(container, 'value').getAttribute('aria-hidden')).toBe('true');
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
    const { container } = mountView(() => example({ value }));
    const element = rootOf(container);
    expect(element.getAttribute('aria-valuemin')).toBe('0');
    expect(element.getAttribute('aria-valuemax')).toBe('100');
    expect(element.getAttribute('aria-valuenow')).toBe(now);
    expect(element.getAttribute('aria-valuetext')).toBe(text);
    expect(element.getAttribute('style')).toBe(style);
    expect(partOf(container, 'value').textContent).toBe(text ?? '');
    for (const el of [element, ...PARTS.map((name) => partOf(container, name))]) expect(stateOf(el)).toBe(state);
  });

  it('writes the percent of min to max with at most three decimals', async () => {
    const props = ref<Record<string, unknown>>({ value: 30, min: 20, max: 60 });
    const { container } = mountView(() => example(props.value));
    expect(rootOf(container).getAttribute('style')).toBe('--progress-percent: 25%;');
    props.value = { value: 1, min: 0, max: 3 };
    await nextTick();
    expect(rootOf(container).getAttribute('style')).toBe('--progress-percent: 33.333%;');
  });

  it('keeps the author style and class beside the variable and refuses to replace the five attributes', () => {
    const { container } = mountView(() =>
      example({
        value: 42,
        style: { color: 'red' },
        class: 'mine',
        role: 'meter',
        'aria-valuenow': 1,
        'aria-valuetext': 'x',
        'aria-valuemin': 5,
        'aria-valuemax': 6,
      }),
    );
    const element = rootOf(container);
    expect(element.getAttribute('style')).toContain('--progress-percent: 42%');
    expect(element.getAttribute('style')).toContain('color: red');
    expect(element.className).toContain('mine');
    expect(element.getAttribute('role')).toBe('progressbar');
    expect(element.getAttribute('aria-valuenow')).toBe('42');
    expect(element.getAttribute('aria-valuetext')).toBe('42%');
    expect(element.getAttribute('aria-valuemin')).toBe('0');
    expect(element.getAttribute('aria-valuemax')).toBe('100');
  });

  it('removes the value attributes when the value goes away', async () => {
    const value = ref<number | null>(42);
    const { container } = mountView(() => example({ value: value.value }));
    value.value = null;
    await nextTick();
    expect(rootOf(container).hasAttribute('aria-valuenow')).toBe(false);
    expect(rootOf(container).hasAttribute('style')).toBe(false);
    expect(partOf(container, 'value').textContent).toBe('');
  });

  it('warns once for a value that is no number and for a bad range', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const props = ref<Record<string, unknown>>({ value: Number.NaN });
    const { container } = mountView(() => example(props.value));
    expect(rootOf(container).hasAttribute('aria-valuenow')).toBe(false);
    props.value = { value: Number.NaN, 'aria-label': 'same' };
    await nextTick();
    expect(warn.mock.calls.filter(([m]) => String(m).includes('not a finite number'))).toHaveLength(1);
    props.value = { value: 5, min: 10, max: 2 };
    await nextTick();
    expect(rootOf(container).getAttribute('aria-valuemax')).toBe('110');
    expect(warn.mock.calls.filter(([m]) => String(m).includes('min below max'))).toHaveLength(1);
  });
});

describe('Progress name', () => {
  it('points at the Label by default and at nothing named by aria-label', async () => {
    const props = ref<Record<string, unknown>>({ id: 'p', value: 1 });
    const { container } = mountView(() => example(props.value));
    expect(rootOf(container).getAttribute('aria-labelledby')).toBe('p-label');
    expect(partOf(container, 'label').id).toBe('p-label');
    expect(screen.getByRole('progressbar', { name: 'Upload' })).toBe(rootOf(container));
    props.value = { id: 'p', value: 1, 'aria-label': 'Storage' };
    await nextTick();
    expect(rootOf(container).getAttribute('aria-label')).toBe('Storage');
    expect(rootOf(container).hasAttribute('aria-labelledby')).toBe(false);
    props.value = { id: 'p', value: 1, 'aria-labelledby': 'h1' };
    await nextTick();
    expect(rootOf(container).getAttribute('aria-labelledby')).toBe('h1');
  });

  const nameWarnings = (warn: MockInstance<(...args: unknown[]) => void>): number =>
    warn.mock.calls.filter(([message]) => String(message).includes('no accessible name')).length;
  const frame = (): Promise<void> =>
    new Promise((resolve) => {
      requestAnimationFrame(() => {
        resolve();
      });
    });

  it('warns once, one frame after mount, when nothing names it', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mountView(() => h(ProgressRoot, { value: 1 }, () => h(ProgressTrack)));
    await frame();
    expect(warn.mock.calls).toEqual([[PROGRESS_NAME_WARNING]]);
  });

  it('skips an aria-hidden element in the shared name check only with skipHidden', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const probe = (skipHidden?: boolean) =>
      defineComponent(() => {
        const element = useTemplateRef<HTMLSpanElement>('element');
        useUnnamedWarning('probe', element, skipHidden === undefined ? {} : { skipHidden });
        return () => h('span', { ref: 'element', 'aria-hidden': 'true' });
      });
    for (const [skipHidden, count] of [
      [undefined, 1],
      [false, 1],
      [true, 0],
    ] as const) {
      warn.mockClear();
      mountView(() => h(probe(skipHidden)));
      await frame();
      expect(nameWarnings(warn), String(skipHidden)).toBe(count);
    }
  });

  it('never warns for a Label, aria-label, aria-labelledby to a heading or aria-hidden', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    mountView(() => [
      example({ value: 1 }),
      h(ProgressRoot, { value: 1, 'aria-label': 'Storage' }),
      h('h2', { id: 'h1' }, 'Heading'),
      h(ProgressRoot, { value: 1, 'aria-labelledby': 'h1' }),
      h(ProgressRoot, { 'aria-hidden': 'true' }),
    ]);
    await frame();
    expect(nameWarnings(warn)).toBe(0);
  });
});

describe('Progress Value part', () => {
  it('follows a value change, and the author content replaces it without touching aria-valuetext', async () => {
    const value = ref(20);
    const own = ref(false);
    const { container } = mountView(() =>
      h(ProgressRoot, { value: value.value, 'aria-label': 'Files' }, () =>
        h(ProgressValue, null, own.value ? () => '6 of 10 files' : undefined),
      ),
    );
    expect(partOf(container, 'value').textContent).toBe('20%');
    value.value = 60;
    await nextTick();
    expect(partOf(container, 'value').textContent).toBe('60%');
    own.value = true;
    await nextTick();
    expect(partOf(container, 'value').textContent).toBe('6 of 10 files');
    expect(rootOf(container).getAttribute('aria-valuetext')).toBe('60%');
  });

  it('uses getValueLabel for both the text and aria-valuetext', () => {
    const { container } = mountView(() =>
      example({ value: 3, max: 5, getValueLabel: (v: number, m: number) => `Step ${String(v)} of ${String(m)}` }),
    );
    expect(partOf(container, 'value').textContent).toBe('Step 3 of 5');
    expect(rootOf(container).getAttribute('aria-valuetext')).toBe('Step 3 of 5');
  });
});

type Exposed = ComponentPublicInstance & { element: Element | null };
const tags = (refs: Map<string, Exposed>): Record<string, string | undefined> =>
  Object.fromEntries(['track', 'indicator', 'label', 'value'].map((name) => [name, refs.get(name)?.element?.tagName]));

describe('Progress as, asChild and element', () => {
  it('lets every part render another element and exposes the element', () => {
    const refs = new Map<string, Exposed>();
    const keep = (name: string) => (instance: unknown) => {
      if (instance) refs.set(name, instance as Exposed);
    };
    const { container } = mountView(() =>
      h(ProgressRoot, { value: 42, 'aria-label': 'x', as: 'div', ref: keep('root') }, () => [
        h(ProgressTrack, { as: 'div', ref: keep('track') }, () =>
          h(ProgressIndicator, { as: 'i', ref: keep('indicator') }),
        ),
        h(ProgressLabel, { as: 'b', ref: keep('label') }, () => 'L'),
        h(ProgressValue, { as: 'em', ref: keep('value') }),
      ]),
    );
    expect(container.firstElementChild?.tagName).toBe('DIV');
    expect(container.firstElementChild?.getAttribute('role')).toBe('progressbar');
    expect(refs.get('root')?.element).toBe(container.firstElementChild);
    expect(tags(refs)).toEqual({ track: 'DIV', indicator: 'I', label: 'B', value: 'EM' });
    expect(refs.get('indicator')?.element?.className).toBe('cck-progress__indicator');
    expect(refs.get('value')?.element?.textContent).toBe('42%');
  });

  it('merges every part onto its child with asChild, the value text going inside the child', () => {
    const { container } = mountView(() =>
      h(ProgressRoot, { value: 42, 'aria-label': 'x', asChild: true }, () =>
        h('section', { 'data-own': 'root' }, [
          h(ProgressTrack, { asChild: true }, () => h('div')),
          h(ProgressValue, { asChild: true }, () => h('output')),
        ]),
      ),
    );
    const section = container.firstElementChild;
    expect(section?.tagName).toBe('SECTION');
    expect(section?.getAttribute('role')).toBe('progressbar');
    expect(section?.getAttribute('data-own')).toBe('root');
    expect(container.querySelector('div')?.className).toBe('cck-progress__track');
    const output = container.querySelector('output');
    expect(output?.className).toBe('cck-progress__value');
    expect(output?.textContent).toBe('42%');
  });

  it('throws a clear error for a part outside the Root', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(() => mountView(() => h(ProgressTrack))).toThrow('<ProgressTrack> must be used inside <ProgressRoot>');
  });
});

describe('Progress accessibility', () => {
  it('has no axe violation, determinate or not', async () => {
    const { container } = mountView(() => [example({ value: 42 }), example()]);
    expect((await axe(container)).violations).toEqual([]);
  });
});
