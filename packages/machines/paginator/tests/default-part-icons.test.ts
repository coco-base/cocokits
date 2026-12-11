import { describe, expect, it } from 'vitest';
import { baseIcons, defaultPartIcons } from '@cocokits/icons';
import { paginatorAnatomy } from '../index';

describe('paginator default part icons', () => {
  it('names only parts of the anatomy, each a base icon', () => {
    const entry: Readonly<Record<string, string>> = defaultPartIcons[paginatorAnatomy.block];
    expect(entry).toEqual({
      first: 'chevrons-left',
      previous: 'chevron-left',
      next: 'chevron-right',
      last: 'chevrons-right',
    });
    for (const [part, iconName] of Object.entries(entry)) {
      expect(Object.keys(paginatorAnatomy.parts)).toContain(part);
      expect(Object.keys(baseIcons)).toContain(iconName);
    }
  });
});
