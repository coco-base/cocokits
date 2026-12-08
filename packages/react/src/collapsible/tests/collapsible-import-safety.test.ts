// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('@cocokits/react/collapsible import safety', () => {
  it('imports in plain Node, without window or document, and exports the namespace and the parts', async () => {
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    expect(Object.keys(entry).sort()).toEqual([
      'Collapsible',
      'CollapsibleContent',
      'CollapsibleIndicator',
      'CollapsibleRoot',
      'CollapsibleTrigger',
    ]);
    expect(entry.Collapsible.Root).toBe(entry.CollapsibleRoot);
    expect(entry.Collapsible.Trigger).toBe(entry.CollapsibleTrigger);
    expect(entry.Collapsible.Indicator).toBe(entry.CollapsibleIndicator);
    expect(entry.Collapsible.Content).toBe(entry.CollapsibleContent);
    expect(
      [entry.CollapsibleRoot, entry.CollapsibleTrigger, entry.CollapsibleIndicator, entry.CollapsibleContent].map(
        (part) => part.displayName,
      ),
    ).toEqual(['Collapsible.Root', 'Collapsible.Trigger', 'Collapsible.Indicator', 'Collapsible.Content']);
  });
});
