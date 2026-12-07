import { Component, input } from '@angular/core';
import { render } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckPaginatorImports } from '../index';
import { stubOverlayApis } from './overlay-stubs';

@Component({
  imports: [...CckPaginatorImports],
  template: `<cck-paginator
    [length]="100"
    [pageSizeOptions]="[10, 20]"
    [hidePageSize]="hidePageSize()"
    [hideRangeLabel]="hideRangeLabel()"
    [showFirstLastButtons]="showFirstLastButtons()"
    [showPageLinks]="showPageLinks()"
  />`,
})
class Host {
  readonly hidePageSize = input(false);
  readonly hideRangeLabel = input(false);
  readonly showFirstLastButtons = input(false);
  readonly showPageLinks = input(false);
}

const combinations = Array.from({ length: 16 }, (_, bits) => ({
  hidePageSize: (bits & 1) !== 0,
  hideRangeLabel: (bits & 2) !== 0,
  showFirstLastButtons: (bits & 4) !== 0,
  showPageLinks: (bits & 8) !== 0,
}));

/** The part classes in the anatomy order, as the layout inputs say. */
function expected(c: (typeof combinations)[number]): { root: string[]; controls: string[] } {
  return {
    root: [
      ...(c.hidePageSize ? [] : ['cck-paginator__page-size-label', 'cck-paginator__page-size']),
      ...(c.hideRangeLabel ? [] : ['cck-paginator__range-label']),
      'cck-paginator__controls',
    ],
    controls: [
      ...(c.showFirstLastButtons ? ['cck-paginator__first'] : []),
      'cck-paginator__previous',
      ...(c.showPageLinks ? ['cck-paginator__list'] : []),
      'cck-paginator__next',
      ...(c.showFirstLastButtons ? ['cck-paginator__last'] : []),
    ],
  };
}

beforeEach(() => {
  stubOverlayApis();
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('Paginator layout inputs', () => {
  it.each(combinations)('draws exactly the parts of %o in the anatomy order', async (combination) => {
    const { container } = await render(Host, { inputs: combination });
    const root = container.querySelector('cck-paginator');
    expect([...(root?.children ?? [])].map((child) => child.className)).toEqual(expected(combination).root);
    const nav = root?.querySelector('nav');
    expect([...(nav?.children ?? [])].map((child) => child.className)).toEqual(expected(combination).controls);
  });

  it('has no public method of the Material paginator and no output other than the two models', async () => {
    const { fixture } = await render(Host);
    const paginator = fixture.debugElement.query((el) => el.name === 'cck-paginator').componentInstance as Record<
      string,
      unknown
    >;
    for (const name of ['nextPage', 'previousPage', 'firstPage', 'lastPage', 'page']) {
      expect(paginator[name]).toBeUndefined();
    }
  });
});
