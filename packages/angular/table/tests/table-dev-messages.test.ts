import { Component } from '@angular/core';
import { render } from '@testing-library/angular';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CckTableImports } from '../index';

const imports = [...CckTableImports];

@Component({
  imports,
  template: `
    <table cckTable aria-label="T">
      <thead cckTableHeader>
        <tr cckTableHeaderRow>
          <th cckTableHeaderCell><button cckTableSortTrigger>A</button></th>
        </tr>
      </thead>
      <tbody cckTableBody>
        <tr cckTableRow>
          <td cckTableCell><button cckTableExpandTrigger></button></td>
        </tr>
      </tbody>
    </table>
  `,
})
class Invalid {
  readonly note: string = 'Invalid';
}

@Component({
  imports,
  template: `
    <table cckTable aria-label="T">
      <thead cckTableHeader>
        <tr cckTableHeaderRow>
          <th cckTableHeaderCell column="a"><button cckTableSortTrigger>A</button></th>
        </tr>
      </thead>
      <tbody cckTableBody>
        <tr cckTableRow value="x">
          <td cckTableCell><button cckTableExpandTrigger></button></td>
        </tr>
      </tbody>
    </table>
  `,
})
class Valid {
  readonly note: string = 'Valid';
}

@Component({
  imports,
  template: `<table cckTable>
    <caption cckTableCaption>
      Name
    </caption>
  </table>`,
})
class WithCaption {
  readonly note: string = 'WithCaption';
}
@Component({ imports, template: `<table cckTable aria-label="Name"></table>` })
class WithLabel {
  readonly note: string = 'WithLabel';
}
@Component({
  imports,
  template: `<span id="n">Name</span>
    <table cckTable aria-labelledby="n"></table>`,
})
class WithLabelledBy {
  readonly note: string = 'WithLabelledBy';
}
@Component({ imports, template: `<table cckTable></table>` })
class WithoutName {
  readonly note: string = 'WithoutName';
}

function spy(): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  vi.spyOn(console, 'error').mockImplementation((message: unknown) => {
    errors.push(String(message));
  });
  vi.spyOn(console, 'warn').mockImplementation((message: unknown) => {
    warnings.push(String(message));
  });
  return { errors, warnings };
}

describe('Table development messages', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('logs one error for a sort trigger without a column and one for an expand trigger without a value', async () => {
    const logs = spy();
    const { fixture } = await render(Invalid);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(logs.errors).toHaveLength(2);
    for (const message of logs.errors) expect(message.startsWith('CocoKits:')).toBe(true);
    expect(logs.errors[0]).toContain('sort trigger');
    expect(logs.errors[1]).toContain('expand trigger');
    expect(logs.warnings).toEqual([]);
  });

  it('logs nothing for a valid table', async () => {
    const logs = spy();
    const { fixture } = await render(Valid);
    await fixture.whenStable();
    expect(logs.errors).toEqual([]);
    expect(logs.warnings).toEqual([]);
  });

  it.each([
    ['a caption', WithCaption, 0],
    ['aria-label', WithLabel, 0],
    ['aria-labelledby', WithLabelledBy, 0],
    ['no name', WithoutName, 1],
  ] as const)('checks the name of a table with %s', async (_name, host, count) => {
    const logs = spy();
    const { fixture } = await render(host);
    await fixture.whenStable();
    expect(logs.warnings).toHaveLength(count);
    for (const message of logs.warnings) expect(message.startsWith('CocoKits:')).toBe(true);
    expect(logs.errors).toEqual([]);
  });
});
