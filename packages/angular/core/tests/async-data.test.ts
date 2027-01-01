import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { injectAsyncData } from '../src/index';
import {
  AsyncProbe,
  deferred,
  renders,
  rendersOf,
  type Deferred,
  type ProbeInput,
  type Render,
} from './loading-fixtures';

interface Inputs {
  readonly input: ProbeInput;
  readonly loading?: boolean;
  readonly autoLoading?: boolean;
}

const shown = (data: string | undefined, loading: boolean, error?: unknown): Render => ({ data, loading, error });

async function mount(inputs: Inputs): Promise<ComponentFixture<AsyncProbe>> {
  const fixture = TestBed.createComponent(AsyncProbe);
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  await fixture.whenStable();
  return fixture;
}

/** The distinct renders in order, without the repeated ones. */
function distinct(all: readonly Render[]): Render[] {
  return all.filter((render, index) => JSON.stringify(render) !== JSON.stringify(all[index - 1]));
}

/** Waits until the Promise settled and the result is rendered. */
async function settled(fixture: ComponentFixture<AsyncProbe>, promise: Promise<unknown>): Promise<void> {
  await Promise.allSettled([promise]);
  await fixture.whenStable();
}

beforeEach(() => {
  renders.clear();
});

describe('injectAsyncData', () => {
  describe('the first render', () => {
    const pending = new Promise<string>(() => undefined);
    it.each<{ title: string; inputs: Inputs; first: Render; later?: Render }>([
      { title: 'a value', inputs: { input: 'v' }, first: shown('v', false) },
      { title: 'a pending Promise', inputs: { input: pending }, first: shown(undefined, true) },
      {
        title: 'a pending Promise without autoLoading',
        inputs: { input: pending, autoLoading: false },
        first: shown(undefined, false),
      },
      {
        title: 'a settled Promise',
        inputs: { input: Promise.resolve('v') },
        first: shown(undefined, true),
        later: shown('v', false),
      },
      { title: 'undefined', inputs: { input: undefined }, first: shown(undefined, false) },
      { title: 'a value and loading', inputs: { input: 'v', loading: true }, first: shown('v', true) },
      { title: 'undefined and loading', inputs: { input: undefined, loading: true }, first: shown(undefined, true) },
    ])('shows $title', async ({ inputs, first, later }) => {
      const fixture = await mount(inputs);
      if (later) await settled(fixture, inputs.input as Promise<string>);
      expect(distinct(rendersOf('probe'))).toEqual(later ? [first, later] : [first]);
    });
  });

  describe('a change after mount', () => {
    /** One step: a new input, or a Promise that settles. Every render from it until the next step shows `shows`. */
    type Step = { shows: Render } & ({ set: ProbeInput } | { settle: () => void; promise: Promise<unknown> });
    const reason = new Error('failed');

    it.each<{ title: string; steps: (a: Deferred<string>, b: Deferred<string>) => Step[] }>([
      {
        title: 'a value to a value',
        steps: () => [
          { set: 'v1', shows: shown('v1', false) },
          { set: 'v2', shows: shown('v2', false) },
        ],
      },
      {
        title: 'a value to a pending Promise, which fulfills',
        steps: (a) => [
          { set: 'v', shows: shown('v', false) },
          { set: a.promise, shows: shown('v', true) },
          {
            settle: () => {
              a.resolve('w');
            },
            promise: a.promise,
            shows: shown('w', false),
          },
        ],
      },
      {
        title: 'a value to a pending Promise, which fails, and a new value after it',
        steps: (a) => [
          { set: 'v', shows: shown('v', false) },
          { set: a.promise, shows: shown('v', true) },
          {
            settle: () => {
              a.reject(reason);
            },
            promise: a.promise,
            shows: shown('v', false, reason),
          },
          { set: 'w', shows: shown('w', false) },
        ],
      },
      {
        title: 'a pending Promise to a value',
        steps: (a) => [
          { set: a.promise, shows: shown(undefined, true) },
          { set: 'v', shows: shown('v', false) },
          {
            settle: () => {
              a.resolve('late');
            },
            promise: a.promise,
            shows: shown('v', false),
          },
        ],
      },
      {
        title: 'a value to a Promise to a value',
        steps: (a) => [
          { set: 'v', shows: shown('v', false) },
          { set: a.promise, shows: shown('v', true) },
          { set: 'v2', shows: shown('v2', false) },
          {
            settle: () => {
              a.resolve('late');
            },
            promise: a.promise,
            shows: shown('v2', false),
          },
        ],
      },
      {
        title: 'a pending Promise to another one',
        steps: (a, b) => [
          { set: 'v', shows: shown('v', false) },
          { set: a.promise, shows: shown('v', true) },
          { set: b.promise, shows: shown('v', true) },
          {
            settle: () => {
              a.resolve('late');
            },
            promise: a.promise,
            shows: shown('v', true),
          },
          {
            settle: () => {
              b.resolve('w');
            },
            promise: b.promise,
            shows: shown('w', false),
          },
        ],
      },
    ])('shows $title', async ({ steps }) => {
      const [first, ...others] = steps(deferred(), deferred());
      if (!first || !('set' in first)) throw new Error('The first step sets the input.');
      const fixture = await mount({ input: first.set });
      const log = rendersOf('probe');
      expect(distinct(log)).toEqual([first.shows]);
      for (const step of others) {
        const before = log.at(-1);
        log.length = 0;
        if ('set' in step) {
          fixture.componentRef.setInput('input', step.set);
          await fixture.whenStable();
        } else {
          step.settle();
          await settled(fixture, step.promise);
        }
        // The result shows in the first render of the step. A Promise that is ignored renders nothing.
        const ignored = 'settle' in step && JSON.stringify(before) === JSON.stringify(step.shows);
        expect(distinct(log)).toEqual(ignored ? [] : [step.shows]);
        expect(fixture.componentInstance.binding.error()).toBe(step.shows.error);
      }
    });
  });

  it('follows the loading inputs after mount', async () => {
    const fixture = await mount({ input: new Promise<string>(() => undefined) });
    const { binding } = fixture.componentInstance;
    expect(binding.loading()).toBe(true);
    fixture.componentRef.setInput('autoLoading', false);
    expect(binding.loading()).toBe(false);
    fixture.componentRef.setInput('loading', true);
    expect(binding.loading()).toBe(true);
  });

  it('does not start the same Promise again when the component renders again', async () => {
    const then = vi.fn();
    const fixture = await mount({ input: { then } });
    for (const version of [1, 2, 3]) {
      const count = rendersOf('probe').length;
      fixture.componentRef.setInput('version', version);
      await fixture.whenStable();
      expect(rendersOf('probe').length).toBeGreaterThan(count);
    }
    expect(then).toHaveBeenCalledTimes(1);
  });

  it('ignores a Promise that settles after the component is destroyed', async () => {
    const { promise, resolve } = deferred<string>();
    const fixture = await mount({ input: promise });
    const { binding } = fixture.componentInstance;
    fixture.destroy();
    resolve('late');
    await promise;
    expect(binding.data()).toBeUndefined();
  });

  it('has no data and does not load without options', () => {
    const binding = TestBed.runInInjectionContext(() => injectAsyncData({}));
    TestBed.tick();
    expect([binding.data(), binding.loading(), binding.error()]).toEqual([undefined, false, undefined]);
  });
});
