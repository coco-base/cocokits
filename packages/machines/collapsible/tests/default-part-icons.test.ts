import { describe, expect, it } from 'vitest';
import { baseIcons, defaultPartIcons } from '@cocokits/icons';
import { collapsibleAnatomy } from '../index';

describe('collapsible default part icons', () => {
  it('names only parts of the anatomy, each a base icon', () => {
    const entry: Readonly<Record<string, string>> = defaultPartIcons[collapsibleAnatomy.block];
    expect(entry).toEqual({ indicator: 'chevron-down' });
    for (const [part, iconName] of Object.entries(entry)) {
      expect(Object.keys(collapsibleAnatomy.parts)).toContain(part);
      expect(Object.keys(baseIcons)).toContain(iconName);
    }
  });
});
