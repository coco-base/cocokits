import { describe, expect, it } from 'vitest';
import { baseIcons, defaultPartIcons } from '@cocokits/icons';
import { breadcrumbAnatomy } from '../index';

describe('breadcrumb default part icons', () => {
  it('names only parts of the anatomy, each a base icon', () => {
    const entry: Readonly<Record<string, string>> = defaultPartIcons[breadcrumbAnatomy.block];
    expect(Object.keys(entry).length).toBeGreaterThan(0);
    for (const [part, iconName] of Object.entries(entry)) {
      expect(Object.keys(breadcrumbAnatomy.parts)).toContain(part);
      expect(Object.keys(baseIcons)).toContain(iconName);
    }
  });

  it('draws a chevron in the separator and a more icon in the ellipsis', () => {
    expect(defaultPartIcons.breadcrumb).toEqual({ separator: 'chevron-right', ellipsis: 'more' });
  });
});
