// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { isFocused } from '../../is-focused';

afterEach(() => {
  document.body.innerHTML = '';
});

describe('isFocused', () => {
  it('is true only for the element that has the focus itself', () => {
    const box = document.body.appendChild(document.createElement('div'));
    box.tabIndex = -1;
    const button = box.appendChild(document.createElement('button'));
    expect(isFocused(button)).toBe(false);
    button.focus();
    expect(isFocused(button)).toBe(true);
    expect(isFocused(box)).toBe(false);
  });

  it.each(['open', 'closed'] as const)('sees the focus in a shadow root: %s', (mode) => {
    const host = document.body.appendChild(document.createElement('div'));
    const button = host.attachShadow({ mode }).appendChild(document.createElement('button'));
    expect(isFocused(button)).toBe(false);
    button.focus();
    expect(isFocused(button)).toBe(true);
  });
});
