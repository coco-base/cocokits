// @vitest-environment node
import '@angular/compiler';
import { Component } from '@angular/core';
import { CckTableImports } from '@cocokits/angular/table';
import { describe, expect, it } from 'vitest';
import { CckTableRowTheme, CckTableTheme } from '../src/index';
import { renderThemedApp } from './ssr-helpers';

@Component({
  selector: 'app-root',
  imports: [CckTableImports, CckTableTheme, CckTableRowTheme],
  template: `<cck-table-container>
    <table cckTable aria-label="Orders" size="sm" gridLines="full" hoverEffect stickyHeader>
      <tbody cckTableBody>
        <tr cckTableRow value="a" color="danger">
          <td cckTableCell>{{ first }}</td>
        </tr>
      </tbody>
    </table>
  </cck-table-container>`,
})
class Root {
  protected readonly first = 'One';
}

describe('theme table on the server', () => {
  it('has no window access and renders the options on the root and the row', async () => {
    expect(typeof window).toBe('undefined');
    const html = await renderThemedApp(Root, true);
    const root = /<table[^>]*class="cck-table"[^>]*>/.exec(html)?.[0] ?? '';
    for (const part of ['data-size="sm"', 'data-grid-lines="full"', 'data-hover-effect=""', 'data-sticky-header=""']) {
      expect(root).toContain(part);
    }
    expect(/<tr[^>]*cck-table__row[^>]*>/.exec(html)?.[0] ?? '').toContain('data-color="danger"');
  });

  it('renders no theme attribute without a provider', async () => {
    const html = await renderThemedApp(Root, false);
    expect(/<table[^>]*class="cck-table"[^>]*>/.exec(html)?.[0] ?? '').not.toContain('data-size');
  });
});
