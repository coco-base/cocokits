import { Component, linkedSignal, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { closeOnLock } from '../src/index';

/** An overlay that follows the `open` of a parent and can be locked. */
@Component({ template: '' })
class Host {
  readonly given = signal(false);
  readonly locked = signal(false);
  readonly open = linkedSignal(() => this.given());
  readonly reports: boolean[] = [];
  readonly lock = closeOnLock({
    open: this.open,
    givenOpen: this.given,
    locked: this.locked,
    close: (isReported) => {
      this.open.set(false);
      if (isReported) this.reports.push(false);
    },
  });
}

async function setup(start: (host: Host) => void = () => undefined) {
  const fixture = TestBed.createComponent(Host);
  const host = fixture.componentInstance;
  const change = async (act: (host: Host) => void): Promise<void> => {
    act(host);
    await fixture.whenStable();
  };
  await change(start);
  return { host, change };
}

/** The parent opens again after it took a close. */
const openAgain = async (host: Host, change: (act: (host: Host) => void) => Promise<void>): Promise<void> => {
  host.given.set(false);
  host.open();
  await change(({ given }) => {
    given.set(true);
  });
};

describe('closeOnLock', () => {
  it('closes an open overlay, reports it once for each lock, and opens nothing after it', async () => {
    const { host, change } = await setup(({ given }) => {
      given.set(true);
    });
    for (const reports of [[false], [false, false]]) {
      host.open.set(true);
      await change(({ locked }) => {
        locked.set(true);
      });
      expect([host.open(), host.reports]).toEqual([false, reports]);
      await change(({ locked }) => {
        locked.set(false);
      });
      expect([host.open(), host.reports]).toEqual([false, reports]);
    }
  });

  it('reports nothing for a lock of the first render', async () => {
    const { host } = await setup(({ given, locked }) => {
      given.set(true);
      locked.set(true);
    });
    expect([host.open(), host.reports]).toEqual([false, []]);
  });

  it('reports the first refused opening at once, and the later ones once at the end of the lock', async () => {
    const { host, change } = await setup(({ locked }) => {
      locked.set(true);
    });
    await openAgain(host, change);
    expect(host.reports).toEqual([false]);
    await openAgain(host, change);
    await openAgain(host, change);
    expect([host.open(), host.reports]).toEqual([false, [false]]);
    await change(({ locked }) => {
      locked.set(false);
    });
    expect([host.open(), host.reports]).toEqual([false, [false, false]]);
  });

  it('counts a close that the lock caused before it was known here', async () => {
    const { host, change } = await setup(({ given }) => {
      given.set(true);
    });
    host.locked.set(true);
    host.lock.beforeClose();
    await change(({ open }) => {
      open.set(false);
    });
    expect(host.reports).toEqual([]);
  });
});
