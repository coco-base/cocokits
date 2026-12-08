// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { h, type VNode } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { arrowDownIcon } from '@cocokits/icons';
import { defineThemeConfig } from '@cocokits/shared';
import { IconProvider, ThemeProvider } from '@cocokits/vue-core';
import { drawnIconsIn } from '../../internal/tests/part-icon-fixtures';
import { BreadcrumbEllipsis, BreadcrumbSeparator } from '../index';
import { bareThemeConfig, mountView, pick } from './fixtures';

afterEach(cleanup);

const named = defineThemeConfig({
  name: 'named',
  components: { breadcrumb: { icons: { separator: 'arrow-down', ellipsis: 'arrow-down' } } },
});

const themed =
  (themeConfig = bareThemeConfig, render: () => VNode[]) =>
  (): VNode =>
    h(IconProvider, { icons: { 'arrow-down': arrowDownIcon } }, () => h(ThemeProvider, { themeConfig }, render));

const marks = (): VNode[] => [h(BreadcrumbSeparator), h(BreadcrumbEllipsis)];

describe('Breadcrumb part icons', () => {
  it('draws chevron-right and more when the parts are empty', () => {
    const { container } = mountView(themed(bareThemeConfig, marks));
    expect(drawnIconsIn(pick(container, '.cck-breadcrumb__separator'))).toEqual(['chevron-right']);
    expect(drawnIconsIn(pick(container, '.cck-breadcrumb__ellipsis'))).toEqual(['more']);
  });

  it('draws the icon the theme names when the registry has it', () => {
    const { container } = mountView(themed(named, marks));
    expect(drawnIconsIn(pick(container, '.cck-breadcrumb__separator'))).toEqual(['arrow-down']);
    expect(drawnIconsIn(pick(container, '.cck-breadcrumb__ellipsis'))).toEqual(['arrow-down']);
  });

  it('replaces the icon with the content the author gives', () => {
    const { container } = mountView(() => [
      h(BreadcrumbSeparator, null, () => '/'),
      h(BreadcrumbEllipsis, null, () => '...'),
    ]);
    expect(pick(container, '.cck-breadcrumb__separator').textContent).toBe('/');
    expect(pick(container, '.cck-breadcrumb__ellipsis').textContent).toBe('...');
    expect(container.querySelectorAll('.cck-svg-icon')).toHaveLength(0);
  });

  it('keeps aria-hidden on both parts in every case', () => {
    const { container } = mountView(() => [
      ...marks(),
      h(BreadcrumbSeparator, null, () => '/'),
      h(BreadcrumbEllipsis, null, () => '...'),
    ]);
    for (const part of container.querySelectorAll('.cck-breadcrumb__separator, .cck-breadcrumb__ellipsis')) {
      expect(part.getAttribute('aria-hidden')).toBe('true');
    }
  });
});
