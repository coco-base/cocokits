import { Component, type ApplicationRef } from '@angular/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { provideCckConfig } from '@cocokits/angular-core';
import { CckTableDataSource, CckTableImports } from '../index';
import { bootstrapOnClient, renderOnServer } from './fixtures';

const names = [{ id: 'ä' }, { id: 'z' }];
const load = vi.fn(() => Promise.resolve({ rows: [{ id: 'r1' }], length: 1 }));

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
  protected readonly remote = new CckTableDataSource<{ id: string }>({ load, defaultQuery: { pageSize: 10 } });
}

describe('CckTableDataSource hydration', () => {
  const apps: ApplicationRef[] = [];
  afterEach(() => {
    for (const app of apps.splice(0)) app.destroy();
    document.body.innerHTML = '';
    vi.restoreAllMocks();
    load.mockClear();
  });

  it('hydrates sv-SE local rows with no warning and calls load once after hydration', async () => {
    const providers = [provideCckConfig({ locale: 'sv-SE' })];
    const html = await renderOnServer(Root, providers);
    expect(load).not.toHaveBeenCalled();
    document.body.innerHTML = /<body[^>]*>([\s\S]*)<\/body>/.exec(html)?.[1] ?? '';

    const problems: unknown[][] = [];
    for (const method of ['error', 'warn'] as const) {
      vi.spyOn(console, method).mockImplementation((...args) => {
        problems.push(args);
      });
    }
    const logs: unknown[][] = [];
    vi.spyOn(console, 'log').mockImplementation((...args) => {
      logs.push(args);
    });
    const app = await bootstrapOnClient(true, Root, providers);
    apps.push(app);
    await app.whenStable();

    expect(logs.some(([message]) => String(message).startsWith('Angular hydrated'))).toBe(true);
    expect(problems).toEqual([]);
    const heads = Array.from(document.querySelectorAll('th')).map((cell) => cell.textContent.trim());
    expect(heads).toEqual(['z', 'ä', 'remote r1']);
    await vi.waitFor(() => {
      expect(load).toHaveBeenCalledTimes(1);
    });
  });
});
