// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Example, Fruits, Opt } from './fixtures';

describe('Autocomplete on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders the closed input with the text of the default value, the clear part and the hidden input, and no list', () => {
    const html = renderToString(
      <Fruits name="fruit" defaultValue="Cherry" clear>
        <Opt value="Apple">Apple</Opt>
        <Opt value="Cherry">Cherry</Opt>
      </Fruits>,
    );
    expect(html).toContain('class="cck-autocomplete__input"');
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-autocomplete="list"');
    expect(html).toContain('aria-haspopup="listbox"');
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('data-state="closed"');
    expect(html).toMatch(/<input[^>]*class="cck-autocomplete__input"[^>]*autoComplete="off"/i);
    expect(html).toMatch(/<input[^>]*class="cck-autocomplete__input"[^>]*value="Cherry"/);
    expect(html).not.toMatch(/<input[^>]*class="cck-autocomplete__input"[^>]*name=/);
    expect(html).toMatch(/<input[^>]*type="text"[^>]*name="fruit"[^>]*value="Cherry"/);
    expect(html).toContain('class="cck-autocomplete__clear"');
    expect(html).not.toContain('aria-controls');
    expect(html).not.toContain('role="listbox"');
    expect(html).not.toContain('role="option"');
    expect(html).not.toContain('cck-autocomplete__content');
  });

  it('renders the clear part hidden while there is nothing to clear', () => {
    const html = renderToString(<Example clear />);
    expect(html).toMatch(/<button[^>]*class="cck-autocomplete__clear"[^>]*hidden/);
    expect(html).toContain('aria-label="Clear"');
  });

  it('renders the text from itemToStringLabel, not from an option', () => {
    const html = renderToString(
      <Fruits<{ id: number; name: string }>
        defaultValue={{ id: 1, name: 'Granny Smith' }}
        itemToStringLabel={(fruit) => fruit.name}
      />,
    );
    expect(html).toMatch(/class="cck-autocomplete__input"[^>]*value="Granny Smith"/);
  });

  it('renders an open-by-default Autocomplete closed: the input says nothing points at a missing list', () => {
    const html = renderToString(<Example defaultOpen />);
    expect(html).toContain('data-state="open"');
    expect(html).not.toContain('aria-controls');
    expect(html).not.toContain('role="listbox"');
    expect(html).not.toContain('aria-activedescendant');
  });

  it('renders the state attributes of a disabled, read-only, required and invalid input', () => {
    const html = renderToString(<Example disabled readOnly required invalid />);
    expect(html).toContain('disabled=""');
    expect(html).toContain('readonly=""');
    expect(html).toContain('data-disabled=""');
    expect(html).toContain('data-readonly=""');
    expect(html).toContain('data-required=""');
    expect(html).toContain('aria-required="true"');
  });

  it('renders the multiple attribute and no text for a list value', () => {
    const html = renderToString(<Example multiple defaultValue={['Apple']} name="fruit" />);
    expect(html).toContain('data-multiple=""');
    expect(html).toMatch(/class="cck-autocomplete__input"[^>]*value=""/);
    expect(html).toMatch(/name="fruit"[^>]*value="Apple"/);
  });
});
