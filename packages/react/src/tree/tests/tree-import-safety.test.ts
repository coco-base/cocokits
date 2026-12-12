// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('@cocokits/react/tree import safety', () => {
  it('imports in plain Node, without window or document, and exports the namespace and the parts', async () => {
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    expect(Object.keys(entry).sort()).toEqual([
      'Tree',
      'TreeConfigProvider',
      'TreeItem',
      'TreeItemCheckbox',
      'TreeItemIndicator',
      'TreeRoot',
    ]);
    expect(entry.Tree.Root).toBe(entry.TreeRoot);
    expect(entry.Tree.Item).toBe(entry.TreeItem);
    expect(entry.Tree.ItemIndicator).toBe(entry.TreeItemIndicator);
    expect(entry.Tree.ItemCheckbox).toBe(entry.TreeItemCheckbox);
    expect(
      [entry.TreeRoot, entry.TreeItem, entry.TreeItemIndicator, entry.TreeItemCheckbox].map((part) => part.displayName),
    ).toEqual(['Tree.Root', 'Tree.Item', 'Tree.ItemIndicator', 'Tree.ItemCheckbox']);
  });
});
