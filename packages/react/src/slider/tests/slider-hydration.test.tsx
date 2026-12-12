// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Slider } from '../index';
import { One, Pair } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('Slider hydration', () => {
  it.each([
    ['one thumb', <One key="o" defaultValue={25} />],
    ['a range', <Pair key="p" />],
    [
      'marks',
      <Slider.Root key="m" aria-label="Level" defaultValue={30} step={10}>
        <Slider.Track>
          <Slider.Marks />
          <Slider.Thumb />
        </Slider.Track>
      </Slider.Root>,
    ],
    [
      'written marks',
      <Slider.Root key="w" aria-label="Level" defaultValue={30}>
        <Slider.Track>
          <Slider.Marks>
            <Slider.Mark value={50}>50</Slider.Mark>
          </Slider.Marks>
          <Slider.Thumb />
        </Slider.Track>
      </Slider.Root>,
    ],
  ])('hydrates %s without a mismatch and leaves the markup unchanged', (_name, ui) => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const container = document.body.appendChild(document.createElement('div'));
    container.innerHTML = renderToString(ui);
    const serverHtml = container.innerHTML;
    render(<StrictMode>{ui}</StrictMode>, { container, hydrate: true });
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
    expect(container.innerHTML).toBe(serverHtml);
  });
});
