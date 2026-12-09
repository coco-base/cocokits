import { describe, expect, it } from 'vitest';
import { getBreadcrumbProps, BREADCRUMB_LABELS, breadcrumbAnatomy, breadcrumbMeta } from '../index';

describe('classes', () => {
  it('renders the seven classes of the anatomy', () => {
    const parts = getBreadcrumbProps();
    expect(breadcrumbAnatomy.block).toBe('breadcrumb');
    expect(parts.root.class).toBe('cck-breadcrumb');
    expect(parts.list.class).toBe('cck-breadcrumb__list');
    expect(parts.item.class).toBe('cck-breadcrumb__item');
    expect(parts.link.class).toBe('cck-breadcrumb__link');
    expect(parts.page.class).toBe('cck-breadcrumb__page');
    expect(parts.separator.class).toBe('cck-breadcrumb__separator');
    expect(parts.ellipsis.class).toBe('cck-breadcrumb__ellipsis');
    expect(Object.keys(breadcrumbAnatomy.parts)).toEqual([
      'root',
      'list',
      'item',
      'link',
      'page',
      'separator',
      'ellipsis',
    ]);
  });

  it('adds only the class to list, item and link', () => {
    const parts = getBreadcrumbProps();
    expect(parts.list).toEqual({ class: 'cck-breadcrumb__list' });
    expect(parts.item).toEqual({ class: 'cck-breadcrumb__item' });
    expect(parts.link).toEqual({ class: 'cck-breadcrumb__link' });
  });
});

describe('aria on the parts', () => {
  it('marks the page as the current page', () => {
    expect(getBreadcrumbProps().page).toEqual({ class: 'cck-breadcrumb__page', 'aria-current': 'page' });
  });

  it('hides the separator and the ellipsis', () => {
    const parts = getBreadcrumbProps();
    expect(parts.separator).toEqual({ class: 'cck-breadcrumb__separator', 'aria-hidden': 'true' });
    expect(parts.ellipsis).toEqual({ class: 'cck-breadcrumb__ellipsis', 'aria-hidden': 'true' });
  });
});

describe('name of the landmark', () => {
  const labels = { root: 'Brotkrumen' };
  const rows: readonly {
    readonly name: string;
    readonly props: Parameters<typeof getBreadcrumbProps>[0];
    readonly label: string | undefined;
    readonly labelledBy: string | undefined;
  }[] = [
    { name: 'nothing', props: undefined, label: 'Breadcrumb', labelledBy: undefined },
    { name: 'empty props', props: {}, label: 'Breadcrumb', labelledBy: undefined },
    { name: 'aria-label', props: { ariaLabel: 'Folder path' }, label: 'Folder path', labelledBy: undefined },
    { name: 'aria-labelledby', props: { ariaLabelledBy: 'where' }, label: undefined, labelledBy: 'where' },
    {
      name: 'both',
      props: { ariaLabel: 'Folder path', ariaLabelledBy: 'where' },
      label: 'Folder path',
      labelledBy: 'where',
    },
    { name: 'empty aria-label', props: { ariaLabel: '' }, label: 'Breadcrumb', labelledBy: undefined },
    {
      name: 'empty aria-label and labelledby',
      props: { ariaLabel: '', ariaLabelledBy: '' },
      label: 'Breadcrumb',
      labelledBy: undefined,
    },
    { name: 'labels', props: { labels }, label: 'Brotkrumen', labelledBy: undefined },
    { name: 'aria-label over labels', props: { ariaLabel: 'Pfad', labels }, label: 'Pfad', labelledBy: undefined },
    {
      name: 'empty aria-label with labels',
      props: { ariaLabel: '', labels },
      label: 'Brotkrumen',
      labelledBy: undefined,
    },
  ];

  it.each(rows)('names the root for $name', ({ props, label, labelledBy }) => {
    const { root } = getBreadcrumbProps(props);
    expect(root['aria-label']).toBe(label);
    expect(root['aria-labelledby']).toBe(labelledBy);
    expect('aria-label' in root).toBe(label !== undefined);
    expect('aria-labelledby' in root).toBe(labelledBy !== undefined);
    expect(root.class).toBe('cck-breadcrumb');
  });
});

describe('purity', () => {
  it('gives equal results for equal input and does not touch the input', () => {
    const props = { ariaLabel: 'x', labels: { root: 'y' } } as const;
    const copy = structuredClone(props);
    expect(getBreadcrumbProps(props)).toEqual(getBreadcrumbProps(props));
    expect(props).toEqual(copy);
  });
});

describe('labels', () => {
  it('has the English default of the root name', () => {
    expect(BREADCRUMB_LABELS).toEqual({ root: 'Breadcrumb' });
  });
});

describe('meta', () => {
  it('declares no data attribute, no role and no keyboard row', () => {
    for (const part of Object.keys(breadcrumbAnatomy.parts)) {
      expect(breadcrumbMeta.dataAttrs[part as keyof typeof breadcrumbMeta.dataAttrs]).toEqual([]);
    }
    expect(breadcrumbMeta.dataAttrDetails).toBeUndefined();
    expect(Object.values(breadcrumbMeta.roles).every((role) => role === null)).toBe(true);
    expect(Object.keys(breadcrumbMeta.roles)).toHaveLength(7);
    expect(breadcrumbMeta.keyboard).toEqual([]);
  });

  it('names the APG pattern and the default elements', () => {
    expect(breadcrumbMeta.apg).toBe('https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/');
    expect(breadcrumbMeta.defaultElements).toEqual({
      root: 'nav',
      list: 'ol',
      item: 'li',
      link: 'a',
      page: 'span',
      separator: 'li',
      ellipsis: 'span',
    });
    expect(breadcrumbMeta.form).toMatch(/^None: /);
  });
});
