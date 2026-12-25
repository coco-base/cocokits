import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CckToastDismiss } from '../index';
import { flush, must, setup, settle, stubPopover, toastById, toasts, useFakeClock, viewport } from './fixtures';

beforeEach(() => {
  stubPopover();
  useFakeClock();
});
afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('CckToast.open', () => {
  it('draws title, description, action and close, and no title or action without them', async () => {
    const { service } = await setup();
    service.open('Saved', 'Undo', { title: 'Done', type: 'success', actionAltText: 'Restore it' });
    await settle();
    const [toast] = toasts();
    expect(toast.querySelector('.cck-toast__title')?.textContent).toBe('Done');
    expect(toast.querySelector('.cck-toast__description')?.textContent).toBe('Saved');
    expect(toast.querySelector('button.cck-toast__action')?.textContent).toBe('Undo');
    expect(toast.querySelector('button.cck-toast__close')?.getAttribute('aria-label')).toBe('Close');
    expect(toast.querySelector('.cck-toast__close svg')).not.toBeNull();

    service.open('Plain');
    await settle();
    const plain = toasts()[0];
    expect(plain.querySelector('.cck-toast__title')).toBeNull();
    expect(plain.querySelector('.cck-toast__action')).toBeNull();
  });

  it('sets the attributes of the anatomy on the viewport and the root', async () => {
    const { service } = await setup();
    service.open('With title', undefined, { title: 'T', type: 'warning', id: 'one' });
    service.open('No title', undefined, { id: 'two' });
    await settle();
    const region = viewport();
    expect(region?.tagName).toBe('CCK-TOAST-VIEWPORT');
    expect(region?.getAttribute('role')).toBe('region');
    expect(region?.getAttribute('aria-label')).toBe('Notifications (F8)');
    expect(region?.getAttribute('tabindex')).toBe('-1');
    const [two, one] = toasts();
    expect(one.getAttribute('role')).toBe('dialog');
    expect(one.getAttribute('aria-modal')).toBe('false');
    expect(one.getAttribute('tabindex')).toBe('0');
    expect(one.getAttribute('aria-labelledby')).toBe('one-title');
    expect(one.getAttribute('aria-describedby')).toBe('one-description');
    expect(one.getAttribute('data-state')).toBe('open');
    expect(one.getAttribute('data-type')).toBe('warning');
    expect(one.hasAttribute('data-limited')).toBe(false);
    expect(two.getAttribute('aria-labelledby')).toBe('two-description');
    expect(two.hasAttribute('aria-describedby')).toBe(false);
    expect(two.hasAttribute('data-type')).toBe(false);
  });

  it('stacks newest first and limits to three, showing the oldest again when a newer one goes', async () => {
    const { service } = await setup();
    for (const name of ['a', 'b', 'c', 'd']) service.open(name, undefined, { id: name, duration: 0 });
    await settle();
    expect(toasts().map((toast) => toast.querySelector('.cck-toast__description')?.textContent)).toEqual([
      'd',
      'c',
      'b',
      'a',
    ]);
    const a = toasts()[3];
    expect(a.hasAttribute('data-limited')).toBe(true);
    expect(a.hasAttribute('hidden')).toBe(true);
    expect(a.hasAttribute('inert')).toBe(true);
    service.getToastById('d')?.dismiss();
    await settle();
    await vi.advanceTimersByTimeAsync(0);
    await settle();
    expect(toasts().map((toast) => toast.hasAttribute('data-limited'))).toEqual([false, false, false]);
  });

  it('closes after the duration, calling afterDismissed once with dismissedByAction false', async () => {
    const { service } = await setup();
    const ref = service.open('Gone soon', undefined, { duration: 1000 });
    const seen: CckToastDismiss[] = [];
    ref.afterDismissed().subscribe((value) => seen.push(value));
    await settle();
    await vi.advanceTimersByTimeAsync(999);
    expect(toasts()).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(2);
    await settle();
    expect(toasts()).toHaveLength(0);
    expect(seen).toEqual([{ dismissedByAction: false }]);
  });

  it('keeps a toast with duration 0', async () => {
    const { service } = await setup();
    service.open('Stays', undefined, { duration: 0 });
    await settle();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(toasts()).toHaveLength(1);
  });

  it('runs onAction and closes with dismissedByAction after a press on the action', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTimeAsync(ms) });
    const { service } = await setup();
    const ref = service.open('Deleted', 'Undo');
    const events: string[] = [];
    ref.onAction().subscribe(() => events.push('action'));
    ref.afterDismissed().subscribe((value) => events.push(`dismissed:${String(value.dismissedByAction)}`));
    await settle();
    await user.click(must(document.querySelector<HTMLElement>('.cck-toast__action')));
    await flush();
    expect(toasts()).toHaveLength(0);
    expect(events).toEqual(['action', 'dismissed:true']);
  });

  it('closes on the close button and on Escape of the toast that holds focus only', async () => {
    const user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTimeAsync(ms) });
    const { service } = await setup();
    service.open('One', undefined, { id: 'one', duration: 0 });
    service.open('Two', undefined, { id: 'two', duration: 0 });
    await settle();
    toastById('two').focus();
    await user.keyboard('{Escape}');
    await flush();
    expect(toasts()).toHaveLength(1);
    await user.click(must(document.querySelector<HTMLElement>('.cck-toast__close')));
    await flush();
    expect(toasts()).toHaveLength(0);
  });

  it.each([
    { how: 'open', title: 'Title only', message: '' },
    { how: 'update', title: 'Title only', message: 'Gone' },
  ])('leaves the description out for an empty message ($how)', async ({ title, message }) => {
    const { service } = await setup();
    const ref = service.open(message, 'Go', { title, id: 'empty', duration: 0 });
    await settle();
    ref.update({ message: '' });
    await settle();
    const [toast] = toasts();
    expect(toast.querySelector('.cck-toast__description')).toBeNull();
    expect(toast.hasAttribute('aria-describedby')).toBe(false);
    expect(toast.getAttribute('aria-labelledby')).toBe('empty-title');
  });

  it.each([{ how: 'open' }, { how: 'update' }])('leaves the title out for an empty title ($how)', async ({ how }) => {
    const { service } = await setup();
    const ref = service.open('Saved', undefined, { title: how === 'open' ? '' : 'Done', id: 'bare', duration: 0 });
    await settle();
    if (how === 'update') ref.update({ title: '' });
    await settle();
    const [toast] = toasts();
    expect(toast.querySelector('.cck-toast__title')).toBeNull();
    expect(toast.getAttribute('aria-labelledby')).toBe('bare-description');
  });

  it('dismissWithAction and dismiss() of the service', async () => {
    const { service } = await setup();
    const ref = service.open('x', 'Go', { duration: 0 });
    service.open('y', undefined, { duration: 0 });
    const seen: boolean[] = [];
    ref.afterDismissed().subscribe((value) => seen.push(value.dismissedByAction));
    ref.dismissWithAction();
    await settle();
    await vi.advanceTimersByTimeAsync(0);
    expect(seen).toEqual([true]);
    service.dismiss();
    await settle();
    await vi.advanceTimersByTimeAsync(0);
    await settle();
    expect(toasts()).toHaveLength(0);
  });
});

describe('toast icon', () => {
  it('draws the icon part first in the root only with an icon', async () => {
    const { service } = await setup();
    service.open('Saved', undefined, { title: 'Done', icon: 'check' });
    await settle();
    const [toast] = toasts();
    const icon = toast.firstElementChild;
    expect(icon?.matches('.cck-toast__icon')).toBe(true);
    expect(icon?.getAttribute('aria-hidden')).toBe('true');
    expect(icon?.querySelector('cck-svg-icon, .cck-svg-icon')).not.toBeNull();

    service.open('Plain');
    await settle();
    expect(toasts()[0].querySelector('.cck-toast__icon')).toBeNull();
  });

  it('adds, changes and keeps the icon on ref.update and on open with an open id', async () => {
    const { service } = await setup();
    const ref = service.open('One', undefined, { id: 'ic', duration: 0 });
    await settle();
    expect(toasts()[0].querySelector('.cck-toast__icon')).toBeNull();
    ref.update({ icon: 'check' });
    await settle();
    expect(toasts()[0].querySelector('.cck-toast__icon')).not.toBeNull();
    ref.update({ message: 'Two' });
    await settle();
    expect(toasts()[0].querySelector('.cck-toast__icon')).not.toBeNull();
    const before = toasts()[0].querySelector('.cck-toast__icon')?.innerHTML;
    service.open('Three', undefined, { id: 'ic', duration: 0, icon: 'info' });
    await settle();
    expect(toasts()[0].querySelector('.cck-toast__description')?.textContent).toBe('Three');
    expect(toasts()[0].querySelector('.cck-toast__icon')?.innerHTML).not.toBe(before);
  });
});

describe('CckToastRef.afterOpened', () => {
  it('emits once after the toast has rendered, also for a subscriber that comes late', async () => {
    const { service } = await setup();
    const ref = service.open('Saved');
    let early = 0;
    ref.afterOpened().subscribe(() => early++);
    expect(early).toBe(0);
    await settle();
    expect(early).toBe(1);
    let late = 0;
    ref.afterOpened().subscribe(() => late++);
    expect(late).toBe(1);
    expect(toasts()).toHaveLength(1);
  });
});

describe('an id opened again while its toast is leaving', () => {
  it('keeps the new ref: the removal of the old toast completes only the old ref', async () => {
    const { service } = await setup();
    const old = service.open('One', undefined, { id: 'again', duration: 0 });
    const events: string[] = [];
    old.afterDismissed().subscribe(() => events.push('old dismissed'));
    await settle();
    old.dismiss();
    const next = service.open('Two', undefined, { id: 'again', duration: 0 });
    next.afterOpened().subscribe(() => events.push('new opened'));
    next.afterDismissed().subscribe(() => events.push('new dismissed'));
    await flush();
    expect(next).not.toBe(old);
    expect(service.getToastById('again')).toBe(next);
    expect(events).toEqual(['old dismissed', 'new opened']);

    old.update({ message: 'Stale' });
    old.dismiss();
    await flush();
    expect(toasts()[0]?.querySelector('.cck-toast__description')?.textContent).toBe('Two');

    service.getToastById('again')?.dismiss();
    await flush();
    expect(events).toEqual(['old dismissed', 'new opened', 'new dismissed']);
  });
});

describe('CckToastRef.update', () => {
  it('changes every field of the update options', async () => {
    const { service } = await setup();
    const ref = service.open('Uploading 1 of 3', 'Cancel', { id: 'up', duration: 0 });
    await settle();
    ref.update({
      message: 'Uploading 2 of 3',
      title: 'Upload',
      type: 'info',
      action: 'Stop',
      actionAltText: 'Stop it',
    });
    await settle();
    const [toast] = toasts();
    expect(toast.querySelector('.cck-toast__description')?.textContent).toBe('Uploading 2 of 3');
    expect(toast.querySelector('.cck-toast__title')?.textContent).toBe('Upload');
    expect(toast.getAttribute('data-type')).toBe('info');
    expect(toast.querySelector('.cck-toast__action')?.textContent).toBe('Stop');
    expect(service.getToastById('up')).toBe(ref);
  });

  it('restarts the timer with a new duration, and does nothing after the toast closed', async () => {
    const { service } = await setup();
    const ref = service.open('x', undefined, { duration: 1000 });
    await settle();
    await vi.advanceTimersByTimeAsync(800);
    ref.update({ duration: 1000 });
    await vi.advanceTimersByTimeAsync(800);
    expect(toasts()).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(300);
    await settle();
    expect(toasts()).toHaveLength(0);
    expect(() => {
      ref.update({ message: 'late' });
    }).not.toThrow();
    expect(service.getToastById(ref.id)).toBeUndefined();
  });

  it('opening with an id that is open updates that toast and returns its ref', async () => {
    const { service } = await setup();
    const first = service.open('One', undefined, { id: 'same', duration: 0 });
    const second = service.open('Two', undefined, { id: 'same', duration: 0 });
    await settle();
    expect(second).toBe(first);
    expect(toasts()).toHaveLength(1);
    expect(toasts()[0].querySelector('.cck-toast__description')?.textContent).toBe('Two');
  });
});
