// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { connectSegmentInput } from '../index';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

it.each([
  { name: 'goes away', value: null, shown: '4', sent: [] },
  { name: 'turns to false', value: 'false', shown: '4', sent: [] },
  { name: 'is written again', value: 'true', shown: '46', sent: ['6'] },
])('the attribute contenteditable $name during a composition', async ({ value, shown, sent }) => {
  const type = vi.fn<(text: string) => void>();
  const segment = document.body.appendChild(document.createElement('span'));
  segment.tabIndex = 0;
  segment.setAttribute('contenteditable', 'true');
  segment.textContent = '4';
  segment.focus();
  const disconnect = connectSegmentInput(segment, { text: () => '4', type, remove: vi.fn() });

  const step = { inputType: 'insertCompositionText', data: '6', isComposing: true };
  segment.dispatchEvent(new CompositionEvent('compositionstart'));
  segment.dispatchEvent(new InputEvent('beforeinput', step));
  (segment.firstChild as Text).data = '46';
  segment.dispatchEvent(new InputEvent('input', step));

  // Chromium sends no end of the composition when the attribute goes away.
  if (value === null) segment.removeAttribute('contenteditable');
  else segment.setAttribute('contenteditable', value);
  await Promise.resolve();
  expect(segment.textContent).toBe(shown);

  segment.dispatchEvent(new CompositionEvent('compositionend', { data: '6' }));
  vi.runAllTimers();
  expect(segment.textContent).toBe('4');
  expect(type.mock.calls.map(([text]) => text)).toEqual(sent);
  disconnect();
});
