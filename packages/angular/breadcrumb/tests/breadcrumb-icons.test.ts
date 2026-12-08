import { render } from '@testing-library/angular';
import { provideCckIcons, provideCckTheme } from '@cocokits/angular-core';
import { plusIcon } from '@cocokits/icons';
import { defineThemeConfig } from '@cocokits/shared';
import { describe, expect, it } from 'vitest';
import { CckBreadcrumbImports } from '../index';

const imports = [...CckBreadcrumbImports];

const TEMPLATE = `
  <nav cckBreadcrumb>
    <ol cckBreadcrumbList>
      <li cckBreadcrumbSeparator id="empty"></li>
      <li cckBreadcrumbSeparator id="filled">/</li>
      <li cckBreadcrumbItem><cck-breadcrumb-ellipsis id="e-empty" /></li>
      <li cckBreadcrumbItem><cck-breadcrumb-ellipsis id="e-filled">..</cck-breadcrumb-ellipsis></li>
    </ol>
  </nav>`;

const icon = (id: string): string | null | undefined =>
  document.querySelector(`#${id} .cck-svg-icon`)?.getAttribute('data-icon');

describe('Breadcrumb icons', () => {
  it('draws chevron-right and more by default, and the author content replaces them', async () => {
    await render(TEMPLATE, { imports });
    expect(icon('empty')).toBe('chevron-right');
    expect(icon('e-empty')).toBe('more');
    expect(document.querySelector('#filled .cck-svg-icon')).toBeNull();
    expect(document.querySelector('#e-filled .cck-svg-icon')).toBeNull();
    for (const id of ['empty', 'filled', 'e-empty', 'e-filled']) {
      expect(document.getElementById(id)?.getAttribute('aria-hidden')).toBe('true');
    }
  });

  it('draws the icon the theme names when it is registered', async () => {
    const theme = defineThemeConfig({
      name: 'test',
      components: { breadcrumb: { icons: { separator: 'plus', ellipsis: 'plus' } } },
    });
    await render(TEMPLATE, {
      imports,
      providers: [provideCckTheme(theme), provideCckIcons({ icons: { plus: plusIcon } })],
    });
    expect(icon('empty')).toBe('plus');
    expect(icon('e-empty')).toBe('plus');
  });
});
