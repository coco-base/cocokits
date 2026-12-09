// @vitest-environment node
import { createSSRApp, h, nextTick, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { view } from '../../internal/tests/mount-helpers';
import { TimeFieldRoot } from '../index';

async function markup(ui: () => VNode): Promise<string> {
  await nextTick();
  return (await renderToString(createSSRApp(view(ui)))).replace(/<!--[\s\S]*?-->/g, '');
}
const segmentTexts = (html: string): string[] =>
  [...html.matchAll(/<span[^>]*class="cck-time-field__segment"[^>]*>([^<]*)<\/span>/g)].map((match) => match[1]);

describe('TimeField on the server', () => {
  it('has no window or document', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders a 12-hour value without reading the clock', async () => {
    const html = await markup(() =>
      h(TimeFieldRoot, { 'aria-label': 'Start', locale: 'en-US', defaultValue: '2026-12-05T14:35:00' }),
    );
    expect(segmentTexts(html)).toEqual(['2', ':', '35', ' ', 'PM']);
    expect(html).toContain('aria-valuetext="2 PM"');
  });

  it('renders the empty texts, seconds and the hidden input', async () => {
    const html = await markup(() =>
      h(TimeFieldRoot, { 'aria-label': 'Start', locale: 'de-DE', granularity: 'second', name: 't' }),
    );
    expect(segmentTexts(html)).toEqual(['––', ':', '––', ':', '––']);
    expect(/<input[^>]*>/.exec(html)?.[0]).toContain('name="t"');
  });

  it('renders a Persian field with the unit names of the locale', async () => {
    const html = await markup(() =>
      h(TimeFieldRoot, { 'aria-label': 'Start', locale: 'fa-IR', defaultValue: '2026-12-05T14:35:00' }),
    );
    expect(html).toMatch(/[\u06F0-\u06F9]/);
  });
});
