// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { getSkeletonProps, skeletonMeta } from '@cocokits/machines/skeleton';
import { ThemeProvider } from '@cocokits/vue-core';
import { Skeleton } from '../index';
import { mountView, pick, testThemeConfig } from './fixtures';

afterEach(cleanup);

const attrsOf = (element: Element): Record<string, string> =>
  Object.fromEntries(element.getAttributeNames().map((name) => [name, element.getAttribute(name) ?? '']));

describe('Skeleton (rendered contract)', () => {
  it('renders one empty span with the class and aria-hidden and nothing else', () => {
    const { container } = mountView(() => h(Skeleton));
    expect(container.querySelectorAll('.cck-skeleton')).toHaveLength(1);
    const root = pick(container, '.cck-skeleton');
    expect(root.tagName.toLowerCase()).toBe(skeletonMeta.defaultElements?.root);
    expect(root.tagName).toBe('SPAN');
    expect(attrsOf(root)).toEqual({ class: 'cck-skeleton', 'aria-hidden': 'true' });
    expect(root.childNodes).toHaveLength(0);
    expect(container.firstElementChild).toBe(root);
  });

  it('renders the attributes of the machine', () => {
    const { container } = mountView(() => h(Skeleton));
    const { root } = getSkeletonProps();
    expect(attrsOf(pick(container, '.cck-skeleton'))).toEqual({
      class: root.class,
      'aria-hidden': root['aria-hidden'],
    });
  });

  it('adds the author class and passes id, style, data-* and hidden through', () => {
    const { container } = mountView(() =>
      h(Skeleton, { class: 'mine', id: 'sk', style: 'width: 8rem', 'data-testid': 't', hidden: true }),
    );
    const root = pick(container, '.cck-skeleton');
    expect([...root.classList].sort()).toEqual(['cck-skeleton', 'mine']);
    expect(root.id).toBe('sk');
    expect(root.getAttribute('style')).toContain('width: 8rem');
    expect(root.getAttribute('data-testid')).toBe('t');
    expect(root.hasAttribute('hidden')).toBe(true);
  });

  it.each(['false', false, 'true'])('keeps aria-hidden "true" when the author writes %s', (value) => {
    const { container } = mountView(() => h(Skeleton, { 'aria-hidden': value }));
    expect(pick(container, '.cck-skeleton').getAttribute('aria-hidden')).toBe('true');
  });

  it('puts the theme attributes on its root', () => {
    const { container } = mountView(() => h(ThemeProvider, { themeConfig: testThemeConfig }, () => h(Skeleton)));
    const root = pick(container, '.cck-skeleton');
    expect(root.getAttribute('data-shape')).toBe('text');
    expect(root.getAttribute('data-animation')).toBe('pulse');
    expect(root.getAttribute('aria-hidden')).toBe('true');
  });

  it('has no data-* attribute without a theme', () => {
    const { container } = mountView(() => h(Skeleton));
    expect(
      pick(container, '.cck-skeleton')
        .getAttributeNames()
        .filter((n) => n.startsWith('data-')),
    ).toEqual([]);
  });
});
