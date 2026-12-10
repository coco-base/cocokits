// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { isInaccessible } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { h, type VNode } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';
import { Skeleton } from '../index';
import { mountView, pick } from './fixtures';

afterEach(cleanup);

describe('Skeleton accessibility', () => {
  it.each<[string, () => VNode]>([
    ['alone', () => h(Skeleton)],
    [
      'in a busy region',
      () => h('section', { 'aria-busy': 'true', 'aria-label': 'Order' }, [h(Skeleton), h(Skeleton)]),
    ],
    ['beside text in a heading', () => h('h3', null, ['Order ', h(Skeleton)])],
  ])('has no axe violations: %s', async (_name, make) => {
    const { container } = mountView(make);
    expect((await axe(container)).violations).toEqual([]);
  });

  it('is hidden from assistive technology and has no role or tab stop', () => {
    const { container } = mountView(() => h(Skeleton));
    const root = pick(container, '.cck-skeleton');
    expect(root.getAttribute('aria-hidden')).toBe('true');
    expect(root.hasAttribute('role')).toBe(false);
    expect(root.hasAttribute('tabindex')).toBe(false);
    expect(isInaccessible(root)).toBe(true);
  });

  it('is not tabbable: Tab goes from the button before it to the button after it', async () => {
    mountView(() => [h('button', { type: 'button' }, 'Before'), h(Skeleton), h('button', { type: 'button' }, 'After')]);
    await userEvent.tab();
    expect(document.activeElement?.textContent).toBe('Before');
    await userEvent.tab();
    expect(document.activeElement?.textContent).toBe('After');
  });
});
