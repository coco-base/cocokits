import { Component, ElementRef, inject, InjectionToken, NgZone, signal, viewChild } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { injectLoadingAnnouncer, type InjectLoadingAnnouncerOptions } from '../src/index';
import { must } from './queries';

const OVERRIDES = new InjectionToken<Partial<InjectLoadingAnnouncerOptions>>('OVERRIDES', { factory: () => ({}) });

@Component({
  template: `
    <label for="city">City</label>
    @if (rendered()) {
      <input #city id="city" [attr.aria-describedby]="described() ? 'hint city-loading' : 'hint'" />
    }
    <button id="other">Other</button>
  `,
})
class Host {
  readonly rendered = signal(true);
  readonly loading = signal(false);
  readonly text = signal('Loading…');
  private readonly city = viewChild<ElementRef<HTMLElement>>('city');
  readonly described = injectLoadingAnnouncer({
    getElement: () => this.city()?.nativeElement ?? null,
    getLoading: () => this.loading(),
    descriptionId: 'city-loading',
    getDescription: () => this.text(),
    getAnnouncement: (name) => (name ? `${name}: loading` : 'Loading'),
    ...inject(OVERRIDES),
  });
}

function mount(loading = false, overrides?: Partial<InjectLoadingAnnouncerOptions>): ComponentFixture<Host> {
  if (overrides) TestBed.configureTestingModule({ providers: [{ provide: OVERRIDES, useValue: overrides }] });
  const fixture = TestBed.createComponent(Host);
  fixture.componentInstance.loading.set(loading);
  TestBed.tick();
  return fixture;
}

const get = (id: string): HTMLElement => must(document.getElementById(id));
const description = (): HTMLElement | null => document.getElementById('city-loading');
const describedBy = (): string | null => get('city').getAttribute('aria-describedby');
const regions = (): Element[] => Array.from(document.querySelectorAll('[aria-live]'));
const spoken = (): (string | null)[] => regions().map((region) => region.textContent);

/** One animation frame. */
const FRAME = 16;

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  TestBed.resetTestingModule();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('injectLoadingAnnouncer', () => {
  it('creates nothing while the control is not loading', () => {
    const fixture = mount();
    expect(fixture.componentInstance.described()).toBe(false);
    expect(describedBy()).toBe('hint');
    expect(description()).toBeNull();
    expect(regions()).toEqual([]);
  });

  it('describes the control only while it loads', () => {
    const fixture = mount();
    const { loading, described } = fixture.componentInstance;
    for (const on of [true, false, true]) {
      loading.set(on);
      TestBed.tick();
      expect(described()).toBe(on);
      expect(describedBy()).toBe(on ? 'hint city-loading' : 'hint');
      expect(description()?.textContent).toBe(on ? 'Loading…' : undefined);
    }
  });

  it('describes a control that loads from the start', () => {
    mount(true);
    expect(describedBy()).toBe('hint city-loading');
    expect(description()?.hidden).toBe(true);
    expect(spoken()).toEqual(['']);
  });

  it('announces the name of the control once, when it has the focus after 1000 ms of loading', () => {
    mount(true);
    get('city').focus();
    vi.advanceTimersByTime(999);
    expect(spoken()).toEqual(['']);
    vi.advanceTimersByTime(1 + FRAME);
    expect(spoken()).toEqual(['City: loading']);
    vi.advanceTimersByTime(1000);
    expect(spoken()).toEqual(['']);
    vi.advanceTimersByTime(5000);
    expect(spoken()).toEqual(['']);
  });

  it('says nothing when the focus is elsewhere, also when it comes later', () => {
    mount(true);
    get('other').focus();
    vi.advanceTimersByTime(1000 + FRAME);
    expect(spoken()).toEqual(['']);
    get('city').focus();
    vi.advanceTimersByTime(2000);
    expect(spoken()).toEqual(['']);
  });

  it('says nothing when loading ends before 1000 ms', () => {
    const fixture = mount(true);
    get('city').focus();
    vi.advanceTimersByTime(900);
    fixture.componentInstance.loading.set(false);
    TestBed.tick();
    vi.advanceTimersByTime(2000);
    expect(spoken()).toEqual(['']);
  });

  it('changes the text of the description without starting the delay again', () => {
    const fixture = mount(true);
    get('city').focus();
    vi.advanceTimersByTime(600);
    fixture.componentInstance.text.set('Wird geladen…');
    TestBed.tick();
    expect(description()?.textContent).toBe('Wird geladen…');
    vi.advanceTimersByTime(400 + FRAME);
    expect(spoken()).toEqual(['City: loading']);
  });

  it('removes the id while the text is empty', () => {
    const fixture = mount(true);
    fixture.componentInstance.text.set('');
    TestBed.tick();
    expect(description()).toBeNull();
    expect(describedBy()).toBe('hint');
  });

  it('starts when the control appears while it is loading', () => {
    const fixture = TestBed.createComponent(Host);
    const { rendered, loading } = fixture.componentInstance;
    rendered.set(false);
    loading.set(true);
    TestBed.tick();
    expect(description()).toBeNull();
    expect(regions()).toEqual([]);
    rendered.set(true);
    TestBed.tick();
    expect(describedBy()).toBe('hint city-loading');
    expect(description()).not.toBeNull();
  });

  it('takes the name and the delay from the options', () => {
    mount(true, { getName: () => 'Town', delay: 300 });
    get('city').focus();
    vi.advanceTimersByTime(300 + FRAME);
    expect(spoken()).toEqual(['Town: loading']);
  });

  it('removes the description, the region and the timers with the component', () => {
    const fixture = mount(true);
    vi.advanceTimersByTime(500);
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    fixture.destroy();
    vi.advanceTimersByTime(FRAME);
    expect(description()).toBeNull();
    expect(regions()).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('starts its timer outside the zone', () => {
    const zone = TestBed.inject(NgZone);
    const runOutside = zone.runOutsideAngular.bind(zone);
    let depth = 0;
    vi.spyOn(zone, 'runOutsideAngular').mockImplementation(<T>(fn: (...args: unknown[]) => T): T => {
      depth += 1;
      try {
        return runOutside(fn);
      } finally {
        depth -= 1;
      }
    });
    const outside: boolean[] = [];
    const start = globalThis.setTimeout;
    vi.spyOn(globalThis, 'setTimeout').mockImplementation(((callback: () => void, delay?: number) => {
      if (delay === 1000) outside.push(depth > 0);
      return start(callback, delay);
    }) as typeof setTimeout);
    mount(true);
    expect(outside).toEqual([true]);
  });
});
