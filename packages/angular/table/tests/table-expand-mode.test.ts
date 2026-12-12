import { Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CckTableImports, type TableExpandMode } from '../index';

@Component({
  imports: [...CckTableImports],
  template: `
    <table
      cckTable
      aria-label="Orders"
      [expandMode]="mode()"
      [(expandedKeys)]="expanded"
      (expandedKeysChange)="events.push($event)"
    >
      <tbody cckTableBody>
        <tr cckTableRow value="a">
          <td cckTableCell><button cckTableExpandTrigger aria-label="Open a"></button></td>
        </tr>
        <tr cckTableDetailRow value="a">
          <td cckTableDetailCell>Detail a</td>
        </tr>
        <tr cckTableRow value="b">
          <td cckTableCell><button cckTableExpandTrigger aria-label="Open b"></button></td>
        </tr>
        <tr cckTableDetailRow value="b">
          <td cckTableDetailCell>Detail b</td>
        </tr>
      </tbody>
    </table>
  `,
})
class Host {
  protected readonly note = 'Orders';
  readonly mode = signal<TableExpandMode>('single');
  readonly expanded = signal<readonly string[]>([]);
  readonly events: (readonly string[])[] = [];
}

const open = (key: string): string | null => screen.getByLabelText(`Open ${key}`).getAttribute('aria-expanded');
const hidden = (): boolean[] => Array.from(document.querySelectorAll('tr[hidden]')).map(() => true);

describe('Table expandMode', () => {
  it('single: opening B after A leaves only B open and emits once with B', async () => {
    const view = await render(Host);
    const user = userEvent.setup();
    await user.click(screen.getByLabelText('Open a'));
    await user.click(screen.getByLabelText('Open b'));
    expect([open('a'), open('b')]).toEqual(['false', 'true']);
    expect(hidden()).toHaveLength(1);
    expect(view.fixture.componentInstance.events.at(-1)).toEqual(['b']);
    await user.click(screen.getByLabelText('Open b'));
    expect(view.fixture.componentInstance.events.at(-1)).toEqual([]);
  });

  it('multiple keeps both open', async () => {
    const view = await render(Host);
    view.fixture.componentInstance.mode.set('multiple');
    const user = userEvent.setup();
    await user.click(screen.getByLabelText('Open a'));
    await user.click(screen.getByLabelText('Open b'));
    expect([open('a'), open('b')]).toEqual(['true', 'true']);
  });

  it('shows a list the parent sets as given', async () => {
    const view = await render(Host);
    view.fixture.componentInstance.expanded.set(['a', 'b']);
    await view.fixture.whenStable();
    expect([open('a'), open('b')]).toEqual(['true', 'true']);
  });
});
