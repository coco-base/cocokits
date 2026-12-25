import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckTimePickerImports } from '../index';
import { root, segment, stubOverlay } from './fixtures';

beforeEach(() => {
  stubOverlay();
});
afterEach(() => {
  vi.restoreAllMocks();
});

const template = `<cck-time-picker aria-label="At" locale="en-US" /><p>Text below</p>`;

describe('Time picker press on empty page area', () => {
  it('leaves no segment focused and no data-focused, and the press keeps its default', async () => {
    await render(template, { imports: [...CckTimePickerImports] });
    segment('minute').focus();
    expect(fireEvent.mouseDown(screen.getByText('Text below'))).toBe(true);
    await vi.waitFor(() => {
      expect(root().hasAttribute('data-focused')).toBe(false);
    });
    expect(document.activeElement).toBe(document.body);
  });

  it('keeps typing after a press on a segment', async () => {
    await render(template, { imports: [...CckTimePickerImports] });
    await userEvent.click(segment('hour'));
    await userEvent.keyboard('2');
    expect(segment('hour').textContent).toBe('2');
    expect(document.activeElement).toBe(segment('minute'));
  });
});
