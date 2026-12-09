// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('@cocokits/react/breadcrumb import safety', () => {
  it('imports in plain Node, without window or document, and exports the namespace and the parts', async () => {
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    expect(Object.keys(entry).sort()).toEqual([
      'Breadcrumb',
      'BreadcrumbConfigProvider',
      'BreadcrumbEllipsis',
      'BreadcrumbItem',
      'BreadcrumbLink',
      'BreadcrumbList',
      'BreadcrumbPage',
      'BreadcrumbRoot',
      'BreadcrumbSeparator',
    ]);
    const parts = [
      ['Root', entry.BreadcrumbRoot],
      ['List', entry.BreadcrumbList],
      ['Item', entry.BreadcrumbItem],
      ['Link', entry.BreadcrumbLink],
      ['Page', entry.BreadcrumbPage],
      ['Separator', entry.BreadcrumbSeparator],
      ['Ellipsis', entry.BreadcrumbEllipsis],
    ] as const;
    for (const [name, part] of parts) {
      expect(entry.Breadcrumb[name]).toBe(part);
      expect(part.displayName).toBe(`Breadcrumb.${name}`);
    }
  });
});
