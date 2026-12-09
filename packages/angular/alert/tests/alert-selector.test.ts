import { render } from '@testing-library/angular';
import { alertAnatomy } from '@cocokits/machines/alert';
import { describe, expect, it, vi } from 'vitest';
import { CckAlertImports } from '../index';

const { classes } = alertAnatomy;

describe('Alert selectors', () => {
  it.each([
    ['cck-alert-icon', '<cck-alert-icon></cck-alert-icon>'],
    ['cck-alert-content', '<cck-alert-content></cck-alert-content>'],
    ['cck-alert-description', '<cck-alert-description></cck-alert-description>'],
    ['cck-alert-actions', '<cck-alert-actions></cck-alert-actions>'],
    ['[cckAlertTitle]', '<div cckAlertTitle></div>'],
  ])('%s outside a cck-alert throws the named error', async (selector, template) => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await expect(render(template, { imports: [...CckAlertImports] })).rejects.toThrow(
      `CocoKits: ${selector} must be placed inside a cck-alert.`,
    );
  });

  it.each(['div', 'h3', 'p'])('puts the title class on a %s', async (tag) => {
    const { container } = await render(`<cck-alert><${tag} cckAlertTitle>T</${tag}></cck-alert>`, {
      imports: [...CckAlertImports],
    });
    const el = container.querySelector(tag);
    expect(el?.classList.contains(classes.title)).toBe(true);
  });

  it('creates no part from an attribute form on another element', async () => {
    const { container } = await render(`<div cckAlert></div><div cckAlertIcon></div><div cckAlertContent></div>`, {
      imports: [...CckAlertImports],
    });
    expect(container.querySelector('[class*="cck-"]')).toBeNull();
  });
});
