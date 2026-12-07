import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { Toggle } from '../../toggle';
import { groupView, type GroupViewOptions } from './fixtures';

const render = (options: GroupViewOptions = {}): Promise<string> =>
  renderToString(createSSRApp({ render: groupView(options) }));
const buttons = (html: string): string[] =>
  [...html.matchAll(/<button\b[^>]*class="cck-toggle"[^>]*>/g)].map((match) => match[0]);
const inputs = (html: string): string[] => [...html.matchAll(/<input\b[^>]*>/g)].map((match) => match[0]);

describe('ToggleGroup server render', () => {
  it('renders the roles, state attributes and no tabindex', async () => {
    const html = await render({ group: { defaultValue: 'center', required: true } });
    const root = /<div\b[^>]*role="radiogroup"[^>]*>/.exec(html)?.[0] ?? '';
    expect(root).toContain('class="cck-toggle-group"');
    expect(root).toContain('aria-label="Alignment"');
    expect(root).toContain('aria-required="true"');
    expect(root).toContain('aria-orientation="horizontal"');
    expect(root).toContain('data-orientation="horizontal"');
    const [left, center] = buttons(html);
    expect(left).toContain('aria-checked="false"');
    expect(left).toContain('role="radio"');
    expect(center).toContain('aria-checked="true"');
    expect(center).toMatch(/\sdata-pressed(?=[\s>=])/);
    for (const button of buttons(html)) expect(button).not.toContain('tabindex');
  });

  it('renders the hidden inputs for a name and the empty one while required', async () => {
    const named = await render({ group: { name: 'align', multiple: true, defaultValue: ['left', 'right'] } });
    expect(inputs(named).map((input) => /\svalue="([^"]*)"/.exec(input)?.[1])).toEqual(['left', 'right']);
    expect(await render({ group: { name: 'align' } })).not.toContain('<input');
    const required = inputs(await render({ group: { required: true } }));
    expect(required).toHaveLength(1);
    expect(required[0]).toMatch(/\srequired(?=[\s>=])/);
  });

  it('renders a multiple group as a group with aria-pressed', async () => {
    const html = await render({ group: { multiple: true, defaultValue: ['left'] } });
    expect(html).toContain('role="group"');
    expect(html).toContain('data-multiple');
    expect(buttons(html)[0]).toContain('aria-pressed="true"');
    expect(buttons(html)[0]).not.toContain('role=');
  });

  it('renders a lone Toggle on the server without a browser API', async () => {
    const html = await renderToString(
      createSSRApp({ render: () => h(Toggle, { defaultPressed: true }, () => 'Bold') }),
    );
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('type="button"');
  });
});
