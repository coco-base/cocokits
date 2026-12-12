// @vitest-environment node
import { Component } from '@angular/core';
import { provideCckConfig } from '@cocokits/angular-core';
import { describe, expect, it, vi } from 'vitest';
import { CckTableDataSource, CckTableImports } from '../index';
import { renderOnServer } from './fixtures';

const names = [{ id: 'ä' }, { id: 'z' }];
const load = vi.fn(() => Promise.resolve({ rows: names, length: 3 }));

@Component({
  selector: 'app-root',
  imports: [CckTableImports],
  template: `
    <table cckTable aria-label="Names">
      <tbody cckTableBody>
        @for (row of local.rows(); track row.id) {
          <tr cckTableRow>
            <th cckTableRowHeaderCell>{{ row.id }}</th>
          </tr>
        }
        @for (row of remote.rows(); track row.id) {
          <tr cckTableRow>
            <th cckTableRowHeaderCell>remote {{ row.id }}</th>
          </tr>
        }
      </tbody>
    </table>
    <p>{{ remote.loading() }}</p>
  `,
})
class Root {
  protected readonly local = new CckTableDataSource<{ id: string }>({
    data: names,
    defaultQuery: { sort: { column: 'id', direction: 'ascending' } },
  });
  protected readonly remote = new CckTableDataSource<{ id: string }>({ load });
}

describe('CckTableDataSource on the server', () => {
  it('sorts local rows in the app locale and never calls load', async () => {
    const html = await renderOnServer(Root, [provideCckConfig({ locale: 'sv-SE' })]);
    const ids = [...html.matchAll(/<th[^>]*>([^<]*)<\/th>/g)].map((match) => match[1]);
    expect(ids).toEqual(['z', 'ä']);
    expect(html).toContain('<p>false</p>');
    expect(load).not.toHaveBeenCalled();
  });
});
