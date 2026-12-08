// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { tableAnatomy } from '@cocokits/machines/table';
import { ThemeProvider } from '@cocokits/react-core';
import { defineThemeConfig } from '@cocokits/shared';
import { Example } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const themeConfig = defineThemeConfig({
  name: 'test',
  components: {
    [tableAnatomy.block]: {
      color: { attrName: 'color', values: ['success', 'danger'], default: null, partNames: ['row'] },
      probe: { attrName: 'probe', values: ['on'], default: 'on', partNames: ['root', 'headerCell', 'cell'] },
    },
  },
});

describe('Table theme', () => {
  it('puts the theme attributes on their parts and renders none without a theme', () => {
    const { rerender } = render(<Example />);
    expect(document.querySelector('[data-probe]')).toBeNull();
    rerender(
      <ThemeProvider themeConfig={themeConfig}>
        <Example />
      </ThemeProvider>,
    );
    expect(document.querySelector('table')?.getAttribute('data-probe')).toBe('on');
    expect(document.querySelector('th')?.getAttribute('data-probe')).toBe('on');
    expect(document.querySelector('td')?.getAttribute('data-probe')).toBe('on');
    expect(document.querySelector('tr')?.hasAttribute('data-probe')).toBe(false);
  });

  it('renders the tone of rowConfig as data-color on the row, and nothing for an undeclared tone', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <ThemeProvider themeConfig={themeConfig}>
        <Example rowConfig={(row) => ({ tone: row.value === 'a' ? 'danger' : 'purple' })} />
      </ThemeProvider>,
    );
    const [first, second] = [...document.querySelectorAll('.cck-table__row')];
    expect(first.getAttribute('data-color')).toBe('danger');
    expect(second.hasAttribute('data-color')).toBe(false);
    expect(error.mock.calls.filter(([text]) => String(text).includes('purple'))).toHaveLength(1);
  });

  it('renders no data-color for a tone without a theme', () => {
    render(<Example rowConfig={() => ({ tone: 'danger' })} />);
    expect(document.querySelector('[data-color]')).toBeNull();
  });
});
