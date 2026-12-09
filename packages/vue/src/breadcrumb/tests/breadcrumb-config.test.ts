// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { provideConfig } from '@cocokits/vue-core';
import { providing } from '../../internal/tests/config-levels';
import { provideBreadcrumbConfig } from '../index';
import { mountView, pick, trail } from './fixtures';

afterEach(cleanup);

const labelOf = (container: Element): string | null => pick(container, '.cck-breadcrumb').getAttribute('aria-label');

describe('Breadcrumb labels.root precedence', () => {
  it('is "Breadcrumb" with nothing set', () => {
    expect(labelOf(mountView(() => trail()).container)).toBe('Breadcrumb');
  });

  it('reads the app-wide key', () => {
    const view = () =>
      providing(
        () => {
          provideConfig({ breadcrumb: { labels: { root: 'App' } } });
        },
        () => trail(),
      );
    expect(labelOf(mountView(view).container)).toBe('App');
  });

  it('prefers the Breadcrumb provider over the app-wide key', () => {
    const view = () =>
      providing(
        () => {
          provideConfig({ breadcrumb: { labels: { root: 'App' } } });
        },
        () =>
          providing(
            () => {
              provideBreadcrumbConfig({ labels: { root: 'Provider' } });
            },
            () => trail(),
          ),
      );
    expect(labelOf(mountView(view).container)).toBe('Provider');
  });

  it('prefers the nearest provider over an outer one', () => {
    const view = () =>
      providing(
        () => {
          provideBreadcrumbConfig({ labels: { root: 'Outer' } });
        },
        () =>
          providing(
            () => {
              provideBreadcrumbConfig({ labels: { root: 'Inner' } });
            },
            () => trail(),
          ),
      );
    expect(labelOf(mountView(view).container)).toBe('Inner');
  });

  it('prefers the labels of the root over every provider', () => {
    const view = () =>
      providing(
        () => {
          provideBreadcrumbConfig({ labels: { root: 'Provider' } });
        },
        () => trail({ labels: { root: 'Root' } }),
      );
    expect(labelOf(mountView(view).container)).toBe('Root');
  });

  it('prefers the author aria-label over every level', () => {
    const view = () =>
      providing(
        () => {
          provideBreadcrumbConfig({ labels: { root: 'Provider' } });
        },
        () => trail({ labels: { root: 'Root' }, 'aria-label': 'Mine' }),
      );
    expect(labelOf(mountView(view).container)).toBe('Mine');
  });

  it('merges labels one text at a time and keeps the default for a text left out', () => {
    const view = () =>
      providing(
        () => {
          provideBreadcrumbConfig({ labels: {} });
        },
        () => h('div', [trail()]),
      );
    expect(labelOf(mountView(view).container)).toBe('Breadcrumb');
  });
});
