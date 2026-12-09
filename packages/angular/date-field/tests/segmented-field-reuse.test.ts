import { Component, computed, forwardRef } from '@angular/core';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import {
  getSegmentedFieldProps,
  type FieldSegment,
  type SegmentedFieldContext,
  type SegmentedFieldEdge,
} from '@cocokits/machines/date-field';
import { defineAnatomy } from '@cocokits/shared';
import { describe, expect, it, vi } from 'vitest';
import {
  CCK_SEGMENTED_FIELD,
  CckDateFieldImports,
  CckFieldHiddenInput,
  CckFieldSegment,
  CckSegmentedFieldBase,
  type DateFieldChangeDetails,
} from '../index';
import { must } from './fixtures';

const probeAnatomy = defineAnatomy({
  block: 'probe',
  parts: {
    root: { name: 'Root', description: 'The group.' },
    segment: { name: 'Segment', description: 'One unit.' },
  },
});

/** A second block on the internals only: units day and month, the probe anatomy, every hook. */
@Component({
  selector: 'cck-probe',
  imports: [CckFieldSegment, CckFieldHiddenInput],
  providers: [{ provide: CCK_SEGMENTED_FIELD, useExisting: forwardRef(() => Probe) }],
  template: `
    @for (segment of segments(); track segment.id) {
      <span [cckFieldSegment]="segment">{{ segment.text }}</span>
    }
    @for (entry of hiddenEntries(); track $index) {
      <input [cckFieldHiddenInput]="entry" />
    }
  `,
})
class Probe extends CckSegmentedFieldBase<'option'> {
  readonly edges: SegmentedFieldEdge[] = [];
  readonly keys: string[] = [];
  takeAltDown = false;
  protected readonly idPrefix = 'cck-probe';
  protected readonly context = computed<SegmentedFieldContext>(() => ({
    ...this.contextProps(),
    anatomy: probeAnatomy,
    units: ['day', 'month'],
  }));
  protected readonly parts = computed(() => getSegmentedFieldProps(this.segmentState(), this.context()));

  setOption(value: Date | null): void {
    this.setValue(value, 'option');
  }

  watch(element: Element): () => void {
    return this.registerInside(element);
  }

  protected override handleEdge(edge: SegmentedFieldEdge): void {
    this.edges.push(edge);
  }

  protected override handleKey(event: KeyboardEvent, segment: FieldSegment): boolean {
    this.keys.push(`${event.key}@${segment.type}`);
    return this.takeAltDown && event.altKey && event.key === 'ArrowDown';
  }
}

const imports = [Probe];
const root = (container: Element): HTMLElement => must(container.querySelector<HTMLElement>('cck-probe'));
const unit = (name: string): HTMLElement =>
  must(document.querySelector<HTMLElement>(`[role="spinbutton"][data-type="${name}"]`));

describe('A block built on the segmented field internals', () => {
  it('renders every segment as a direct child of the root, with the engine ids and the probe class', async () => {
    const { container } = await render(`<cck-probe aria-label="Probe" locale="en-US" id="p" name="n" />`, { imports });
    const element = root(container);
    expect(element.className).toBe(probeAnatomy.classes.root);
    expect(element.getAttribute('role')).toBe('group');
    const segments = Array.from(element.children).filter((child) =>
      child.classList.contains(probeAnatomy.classes.segment),
    );
    expect(segments.map((child) => child.id)).toEqual(['p-month', 'p-literal-1', 'p-day']);
    const others = Array.from(element.children).filter(
      (child) => !child.classList.contains(probeAnatomy.classes.segment),
    );
    expect(others.map((child) => child.tagName)).toEqual(['INPUT']);
    expect(element.lastElementChild).toBe(others[0]);
    expect(element.querySelector('[class*="cck-date-field"]')).toBeNull();
    expect(Array.from(element.querySelectorAll('*')).some((child) => child.tagName.startsWith('CCK-'))).toBe(false);
  });

  it('takes its host attributes from the subclass: the class, the group role and the form facts', async () => {
    const { container } = await render(`<cck-probe aria-label="Probe" locale="en-US" required readonly />`, {
      imports,
    });
    const element = root(container);
    expect(element.hasAttribute('data-required')).toBe(true);
    expect(element.hasAttribute('data-readonly')).toBe(true);
    expect(element.getAttribute('aria-label')).toBe('Probe');
  });

  it('accepts typed digits, moves focus with the arrows and reports blur once', async () => {
    const touch = vi.fn();
    await render(`<cck-probe aria-label="Probe" locale="en-US" (touch)="touch()" /><button>out</button>`, {
      imports,
      componentProperties: { touch },
    });
    await userEvent.click(unit('month'));
    await userEvent.keyboard('3');
    expect(unit('month').textContent).toBe('3');
    await userEvent.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(unit('day'));
    await userEvent.keyboard('1');
    await userEvent.click(screen.getByText('out'));
    expect(touch).toHaveBeenCalledTimes(1);
  });

  it('reports each edge effect once, and a Date field ignores it', async () => {
    const { fixture } = await render(`<cck-probe aria-label="Probe" locale="en-US" [value]="v" />`, {
      imports,
      componentProperties: { v: new Date(2026, 5, 15) },
    });
    const probe = must(fixture.debugElement.children[0]).componentInstance as Probe;
    unit('day').focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(probe.edges).toEqual(['after-last']);
    expect(document.activeElement).toBe(unit('day'));
    unit('month').focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(probe.edges).toEqual(['after-last', 'before-first']);
    await userEvent.keyboard('{ArrowUp}');
    expect(probe.edges).toHaveLength(2);
  });

  it('runs the key hook before the engine: a taken key changes nothing and is not prevented', async () => {
    const { fixture } = await render(`<cck-probe aria-label="Probe" locale="en-US" [value]="v" />`, {
      imports,
      componentProperties: { v: new Date(2026, 5, 15) },
    });
    const probe = must(fixture.debugElement.children[0]).componentInstance as Probe;
    const details = vi.fn();
    probe.valueChangeDetails.subscribe(details);
    probe.takeAltDown = true;
    unit('day').focus();
    const taken = new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true, bubbles: true, cancelable: true });
    unit('day').dispatchEvent(taken);
    expect(taken.defaultPrevented).toBe(false);
    expect(unit('day').textContent).toBe('15');
    expect(details).not.toHaveBeenCalled();
    await userEvent.keyboard('{ArrowDown}');
    expect(unit('day').textContent).toBe('14');
    expect(details).toHaveBeenCalledTimes(1);
    const vetoed = new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true });
    vetoed.preventDefault();
    const before = probe.keys.length;
    unit('day').dispatchEvent(vetoed);
    expect(probe.keys).toHaveLength(before);
  });

  it('sets the value with its own reason on an empty, a half-filled and a complete field, and null empties it', async () => {
    const { fixture } = await render(`<cck-probe aria-label="Probe" locale="en-US" />`, { imports });
    const probe = must(fixture.debugElement.children[0]).componentInstance as Probe;
    const details = vi.fn<(value: { value: Date | null; reason: string }) => void>();
    probe.valueChangeDetails.subscribe(details);
    probe.setOption(new Date(2026, 0, 2));
    await fixture.whenStable();
    expect(unit('month').textContent).toBe('1');
    expect(details).toHaveBeenCalledTimes(1);
    expect(details.mock.calls[0]?.[0].reason).toBe('option');
    unit('day').focus();
    await userEvent.keyboard('{Backspace}{Backspace}');
    expect(unit('day').textContent).toBe('dd');
    details.mockClear();
    probe.setOption(new Date(2026, 3, 4));
    await fixture.whenStable();
    expect(unit('day').textContent).toBe('4');
    expect(details).toHaveBeenCalledTimes(1);
    probe.setOption(new Date(2026, 5, 6));
    probe.setOption(null);
    await fixture.whenStable();
    expect(unit('month').textContent).toBe('mm');
    expect(unit('day').textContent).toBe('dd');
    expect(details.mock.calls.at(-1)?.[0].value).toBeNull();
  });

  it('keeps the public reason of the Date field closed', () => {
    // @ts-expect-error 'option' belongs to a block that widens its own reasons.
    const reason: DateFieldChangeDetails['reason'] = 'option';
    expect(reason).toBe('option');
  });

  it('counts a registered element as inside: no blur between it and the field, a blur when it leaves', async () => {
    const touch = vi.fn();
    const { fixture } = await render(
      `<cck-probe aria-label="Probe" locale="en-US" (touch)="touch()" /><button>trigger</button><button>out</button>`,
      { imports, componentProperties: { touch } },
    );
    const probe = must(fixture.debugElement.children[0]).componentInstance as Probe;
    const trigger = screen.getByText('trigger');
    const stop = probe.watch(trigger);
    await userEvent.click(unit('month'));
    await waitFor(() => {
      expect(root(document.body).hasAttribute('data-focused')).toBe(true);
    });
    await userEvent.click(trigger);
    expect(touch).not.toHaveBeenCalled();
    expect(root(document.body).hasAttribute('data-focused')).toBe(true);
    await userEvent.click(unit('month'));
    expect(touch).not.toHaveBeenCalled();
    await userEvent.click(trigger);
    await userEvent.click(screen.getByText('out'));
    expect(touch).toHaveBeenCalledTimes(1);
    expect(root(document.body).hasAttribute('data-focused')).toBe(false);
    stop();
    await userEvent.click(unit('month'));
    await userEvent.click(trigger);
    expect(touch).toHaveBeenCalledTimes(2);
  });

  it('is used by the Date field itself without a hook', async () => {
    await render(`<cck-date-field aria-label="x" locale="en-US" [value]="v" />`, {
      imports: [...CckDateFieldImports],
      componentProperties: { v: new Date(2026, 5, 15) },
    });
    unit('day').focus();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowDown}');
    expect(unit('year').textContent).toBe('2025');
  });
});
