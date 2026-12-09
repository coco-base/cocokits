import { describe, expect, it } from 'vitest';
import * as entry from '../src/index';
import type { Icon } from '../src/index';

const pack = Object.entries(entry).filter(([name]) => name.endsWith('Icon')) as [string, Icon][];

const NAMES = [
  'arrow-up',
  'arrow-down',
  'arrow-left',
  'arrow-right',
  'chevron-up',
  'chevron-down',
  'chevron-left',
  'chevron-right',
  'check',
  'check-circle',
  'close',
  'plus',
  'minus',
  'search',
  'info',
  'warning',
  'email',
  'link',
  'copy',
  'code',
  'heart',
  'heart-fill',
  'user',
  'menu',
  'setting',
  'tools',
  'trash',
  'light',
  'dark',
  'mic',
  'card',
  'dollar',
  'pizza-slice',
  'steak',
  'volume-mute',
  'volume-off',
  'volume-low',
  'volume',
  'volume-high',
  'circle-xmark',
  'diamonds',
  'resize',
  'house',
  'chevron-up-down',
  'eye',
  'eye-off',
  'phone',
  'mic-off',
  'more',
  'chevrons-left',
  'chevrons-right',
  'calendar',
  'clock',
  'bold',
  'italic',
  'underline',
  'align-left',
  'align-center',
  'align-right',
  'list',
  'grid',
  'upload',
];

const camel = (name: string): string => name.replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase()) + 'Icon';

describe('@cocokits/icons pack', () => {
  it('exports exactly the listed icons, one per name', () => {
    expect(pack.map(([name]) => name).sort()).toEqual(NAMES.map(camel).sort());
    expect(new Set(NAMES).size).toBe(NAMES.length);
  });

  it.each(pack)('%s has a viewBox and a body that paints with currentColor only', (_name, icon) => {
    expect(icon.viewBox).toMatch(/^\d+ \d+ \d+ \d+$/);
    expect(icon.body).toMatch(/^<(path|rect) /);
    expect(icon.body).toContain('fill="currentColor"');
    expect(icon.body).not.toMatch(/#[0-9a-f]{3,8}|rgb|hsl|stroke=/i);
    expect(icon.body.match(/fill="([^"]*)"/g)?.every((fill) => fill === 'fill="currentColor"')).toBe(true);
  });
});

describe('@cocokits/icons even-odd outlines', () => {
  it.each(pack)('%s sets no fill rule other than even-odd', (_name, icon) => {
    expect(icon.body).not.toMatch(/(fill|clip)-rule="nonzero"/);
  });

  it.each(['eye', 'eyeOff', 'micOff', 'more', 'phone'])('%sIcon is drawn with even-odd outlines', (name) => {
    const icon = pack.find(([exported]) => exported === `${name}Icon`)?.[1];
    if (!icon) throw new Error(`${name}Icon is not in the pack`);
    expect(icon.body).toContain('fill-rule="evenodd"');
    expect(icon.body.match(/<path /g)).toHaveLength(1);
  });
});

describe('@cocokits/icons toggle icons', () => {
  const NEW = ['bold', 'italic', 'underline', 'align-left', 'align-center', 'align-right', 'list', 'grid'];

  it.each(NEW)('%s is in the pack, in the 24 box, painted with currentColor only', (name) => {
    const icon = (entry as unknown as Record<string, Icon | undefined>)[camel(name)];
    expect(icon?.viewBox).toBe('0 0 24 24');
    expect(icon?.body).toContain('fill="currentColor"');
    expect(icon?.body).not.toMatch(/#[0-9a-f]{3,8}|rgb|hsl|stroke=/i);
  });

  it.each(NEW)('%s is not a base icon', (name) => {
    expect(Object.keys(entry.baseIcons)).not.toContain(name);
  });
});

describe('@cocokits/icons base icons and defaults', () => {
  it('holds the twelve base icons, each the pack icon of its name', () => {
    const names = [
      'chevron-down',
      'chevron-left',
      'chevron-right',
      'chevrons-left',
      'chevrons-right',
      'check',
      'minus',
      'plus',
      'close',
      'more',
      'calendar',
      'clock',
    ] as const;
    expect(Object.keys(entry.baseIcons)).toEqual(names);
    const packIcons = entry as unknown as Record<string, Icon>;
    for (const name of names) expect(entry.baseIcons[name]).toBe(packIcons[camel(name)]);
  });

  it('draws the four new icons in the 24 by 24 view box, the double chevrons as two chevrons', () => {
    for (const icon of [entry.calendarIcon, entry.clockIcon, entry.chevronsLeftIcon, entry.chevronsRightIcon]) {
      expect(icon.viewBox).toBe('0 0 24 24');
    }
    expect(entry.chevronsLeftIcon.body.match(/M/g)).toHaveLength(2);
    expect(entry.chevronsRightIcon.body.match(/M/g)).toHaveLength(2);
  });

  it('names a base icon for every default part icon', () => {
    const names = Object.values(entry.defaultPartIcons).flatMap((parts) => Object.values(parts));
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) expect(Object.keys(entry.baseIcons)).toContain(name);
  });
});

describe('@cocokits/icons upload', () => {
  it('is drawn in the 24 by 24 view box', () => {
    expect(entry.uploadIcon.viewBox).toBe('0 0 24 24');
  });
});
