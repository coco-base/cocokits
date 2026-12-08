// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { TimeField } from '../index';

const segmentTexts = (html: string): string[] =>
  [...html.matchAll(/<span[^>]*class="cck-time-field__segment"[^>]*>([^<]*)<\/span>/g)].map((match) => match[1]);

describe('TimeField on the server', () => {
  it('renders an en-US 12-hour value with its day period', () => {
    const html = renderToString(<TimeField.Root aria-label="Start" locale="en-US" defaultValue="2026-12-05T14:35" />);
    expect(segmentTexts(html)).toEqual(['2', ':', '35', ' ', 'PM']);
  });

  it('renders the label texts of an empty field and reads no clock', () => {
    const html = renderToString(<TimeField.Root aria-label="Start" locale="de-DE" granularity="second" name="t" />);
    expect(segmentTexts(html)).toEqual(['––', ':', '––', ':', '––']);
    expect(html).toContain('name="t"');
  });
});
