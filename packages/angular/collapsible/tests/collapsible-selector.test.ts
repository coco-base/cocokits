import { render } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { CckCollapsibleImports } from '../index';

const imports = [...CckCollapsibleImports];

describe('Collapsible selectors', () => {
  it('creates no part from the attribute form on another element', async () => {
    const { container } = await render(`<div cckCollapsible></div><div cckCollapsibleTrigger></div>`, { imports });
    expect(container.querySelector('[class*="cck-"]')).toBeNull();
  });

  it.each([
    ['cckCollapsibleTrigger', `<button cckCollapsibleTrigger>x</button>`],
    ['cck-collapsible-content', `<cck-collapsible-content>x</cck-collapsible-content>`],
    ['cck-collapsible-indicator', `<cck-collapsible-indicator />`],
  ])('throws the named error for %s outside a root', async (name, template) => {
    await expect(render(template, { imports })).rejects.toThrow(`${name} must be placed inside a <cck-collapsible>`);
  });
});
