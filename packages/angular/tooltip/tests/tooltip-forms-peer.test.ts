import { expect, it, vi } from 'vitest';

// An application can use the Tooltip without the optional peer `@angular/forms`.
vi.mock('@angular/forms', () => {
  throw new Error('@angular/forms is not installed');
});
vi.mock('@angular/forms/signals', () => {
  throw new Error('@angular/forms is not installed');
});

it('the Tooltip loads without the forms package', async () => {
  const entry = await import('../index');
  expect(entry.CckTooltip).toBeDefined();
});
