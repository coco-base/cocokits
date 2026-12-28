// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { trackWrittenContent } from '../written-content';

describe('trackWrittenContent', () => {
  it('shows the last of two new texts when the browser replaced the node between them', () => {
    let text = '4';
    const element = document.createElement('span');
    element.textContent = text;
    const own = element.firstChild as Text;
    const content = trackWrittenContent(element, () => text);
    text = '9';
    own.data = '9';
    content.beforeWrite();
    element.replaceChildren('96');
    content.afterWrite();
    text = '10';
    (element.firstChild as Text).data = '10';
    content.putBack();
    expect([...element.childNodes]).toEqual([own]);
    expect(element.textContent).toBe('10');
  });
});
