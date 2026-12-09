// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { plusIcon } from '@cocokits/icons';
import { IconProvider, ThemeProvider } from '@cocokits/react-core';
import { defineThemeConfig } from '@cocokits/shared';
import { drawnIconsIn } from '../../internal/tests/part-icon-fixtures';
import { Breadcrumb } from '../index';

afterEach(cleanup);

function Marks() {
  return (
    <Breadcrumb.Root>
      <Breadcrumb.List>
        <Breadcrumb.Separator data-testid="empty" />
        <Breadcrumb.Separator data-testid="filled">/</Breadcrumb.Separator>
        <Breadcrumb.Item>
          <Breadcrumb.Ellipsis data-testid="e-empty" />
        </Breadcrumb.Item>
        <Breadcrumb.Item>
          <Breadcrumb.Ellipsis data-testid="e-filled">..</Breadcrumb.Ellipsis>
        </Breadcrumb.Item>
      </Breadcrumb.List>
    </Breadcrumb.Root>
  );
}

const icons = (id: string): (string | null)[] => drawnIconsIn(document.querySelector(`[data-testid="${id}"]`));

describe('Breadcrumb icons', () => {
  it('draws chevron-right and more by default, and the author content replaces them', () => {
    render(<Marks />);
    expect(icons('empty')).toEqual(['chevron-right']);
    expect(icons('e-empty')).toEqual(['more']);
    expect(icons('filled')).toEqual([]);
    expect(icons('e-filled')).toEqual([]);
    for (const id of ['empty', 'filled', 'e-empty', 'e-filled']) {
      expect(document.querySelector(`[data-testid="${id}"]`)?.getAttribute('aria-hidden')).toBe('true');
    }
  });

  it('draws the icon the theme names when it is registered', () => {
    const theme = defineThemeConfig({
      name: 'test',
      components: { breadcrumb: { icons: { separator: 'plus', ellipsis: 'plus' } } },
    });
    render(
      <ThemeProvider themeConfig={theme}>
        <IconProvider icons={{ plus: plusIcon }}>
          <Marks />
        </IconProvider>
      </ThemeProvider>,
    );
    expect(icons('empty')).toEqual(['plus']);
    expect(icons('e-empty')).toEqual(['plus']);
  });
});
