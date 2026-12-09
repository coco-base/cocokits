import { describe, expect, it } from 'vitest';
import { baseIcons, defaultPartIcons } from '@cocokits/icons';
import { tableAnatomy } from '../index';

describe('table default part icons', () => {
  it('names only parts of the anatomy, each a base icon', () => {
    const entry: Readonly<Record<string, string>> = defaultPartIcons[tableAnatomy.block];
    expect(Object.keys(entry).sort()).toEqual(['expandTrigger', 'sortIndicator']);
    for (const [part, iconName] of Object.entries(entry)) {
      expect(Object.keys(tableAnatomy.parts)).toContain(part);
      expect(Object.keys(baseIcons)).toContain(iconName);
    }
  });
});
