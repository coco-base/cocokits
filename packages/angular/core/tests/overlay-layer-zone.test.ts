import { ApplicationRef, ErrorHandler, NgZone } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DismissLayer } from '@cocokits/cdk/dismissal';
import { CckOverlayLayer } from '../src/overlay-layer';

const press = (): boolean => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'x', bubbles: true }));

describe('CckOverlayLayer, a key while the overlay is open', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('enters the zone for the first key only, because that makes it render', () => {
    // The part of a zone that Angular reads: the properties of the zone that runs.
    const zone = { get: (key: string) => (key === 'isAngularZone' ? true : undefined) };
    vi.stubGlobal('Zone', { current: zone });
    TestBed.configureTestingModule({ providers: [CckOverlayLayer] });
    const ngZone = TestBed.inject(NgZone);
    const layer = TestBed.inject(CckOverlayLayer);
    layer.current = {} as DismissLayer;
    const tick = vi.spyOn(TestBed.inject(ApplicationRef), 'tick');
    const run = vi.spyOn(ngZone, 'run');
    press();
    press();
    press();
    expect(tick).not.toHaveBeenCalled();
    expect(run).toHaveBeenCalledTimes(1);
    layer.renderSoon();
    expect(run).toHaveBeenCalledTimes(1);
    layer.current = null;
  });

  it('renders an opened overlay without a zone after the event, and not when it closed again', async () => {
    TestBed.configureTestingModule({ providers: [CckOverlayLayer] });
    const layer = TestBed.inject(CckOverlayLayer);
    const tick = vi.spyOn(TestBed.inject(ApplicationRef), 'tick');
    layer.current = {} as DismissLayer;
    layer.renderSoon();
    expect(tick).not.toHaveBeenCalled();
    await Promise.resolve();
    expect(tick).toHaveBeenCalledTimes(1);
    layer.renderSoon();
    layer.current = null;
    await Promise.resolve();
    expect(tick).toHaveBeenCalledTimes(1);
  });

  it('gives an error of a render to the error handler of the app', async () => {
    const handleError = vi.fn();
    TestBed.configureTestingModule({
      providers: [CckOverlayLayer, { provide: ErrorHandler, useValue: { handleError } }],
    });
    const layer = TestBed.inject(CckOverlayLayer);
    const error = new Error('render failed');
    vi.spyOn(TestBed.inject(ApplicationRef), 'tick').mockImplementation(() => {
      throw error;
    });
    layer.current = {} as DismissLayer;
    layer.renderSoon();
    await Promise.resolve();
    expect(handleError.mock.calls).toEqual([[error]]);
    press();
    expect(handleError.mock.calls).toEqual([[error], [error]]);
    layer.current = null;
  });
});
