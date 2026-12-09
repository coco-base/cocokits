// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { Table } from '../src/index';
import { html } from './helpers';

describe('theme table on the server', () => {
  it('has no window or document, so the import and render prove no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders the options on the root and the color on the row', () => {
    const markup = html(
      <Table.Container>
        <Table.Root aria-label="Orders" size="sm" gridLines="full" hoverEffect stickyHeader>
          <Table.Body>
            <Table.Row value="a" color="danger">
              <Table.Cell>One</Table.Cell>
            </Table.Row>
          </Table.Body>
        </Table.Root>
      </Table.Container>,
    );
    const root = /<table[^>]*cck-table"[^>]*>/.exec(markup)?.[0] ?? '';
    for (const part of ['data-size="sm"', 'data-grid-lines="full"', 'data-hover-effect=""', 'data-sticky-header=""']) {
      expect(root).toContain(part);
    }
    expect(/<tr[^>]*cck-table__row[^>]*>/.exec(markup)?.[0] ?? '').toContain('data-color="danger"');
  });
});
