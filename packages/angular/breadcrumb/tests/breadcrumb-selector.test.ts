import { Directive, HostBinding } from '@angular/core';
import { render } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { CckBreadcrumbImports } from '../index';

const imports = [...CckBreadcrumbImports];

@Directive({ selector: '[standIn]' })
class StandIn {
  @HostBinding('attr.data-stand-in') readonly mark = 'yes';
}

describe('Breadcrumb selectors', () => {
  it.each([
    '<div cckBreadcrumbList></div>',
    '<span cckBreadcrumbItem></span>',
    '<button cckBreadcrumbLink></button>',
    '<span cckBreadcrumbSeparator></span>',
    '<div cckBreadcrumb></div>',
  ])('creates no part on another element: %s', async (markup) => {
    const { container } = await render(markup, { imports });
    expect(container.querySelector('[class*="cck-"]')).toBeNull();
  });

  it.each([
    ['ol[cckBreadcrumbList]', '<ol cckBreadcrumbList></ol>'],
    ['li[cckBreadcrumbItem]', '<li cckBreadcrumbItem></li>'],
    ['a[cckBreadcrumbLink]', '<a cckBreadcrumbLink></a>'],
    ['cck-breadcrumb-page', '<cck-breadcrumb-page></cck-breadcrumb-page>'],
    ['li[cckBreadcrumbSeparator]', '<li cckBreadcrumbSeparator></li>'],
    ['cck-breadcrumb-ellipsis', '<cck-breadcrumb-ellipsis />'],
  ])('%s outside a nav throws the named error', async (selector, markup) => {
    await expect(render(markup, { imports })).rejects.toThrow(
      `CocoKits: ${selector} must be placed inside a nav[cckBreadcrumb].`,
    );
  });

  it('keeps href, the class and another directive on the same link', async () => {
    await render(
      `<nav cckBreadcrumb><ol cckBreadcrumbList><li cckBreadcrumbItem><a cckBreadcrumbLink standIn class="mine" href="/x">X</a></li></ol></nav>`,
      { imports: [...imports, StandIn] },
    );
    const link = document.querySelector('a');
    expect(link?.getAttribute('href')).toBe('/x');
    expect(link?.className).toBe('mine cck-breadcrumb__link');
    expect(link?.getAttribute('data-stand-in')).toBe('yes');
  });
});
