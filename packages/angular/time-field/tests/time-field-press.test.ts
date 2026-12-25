import { fireEvent, render, screen } from '@testing-library/angular';
import { describe, expect, it } from 'vitest';
import { CckTimeFieldImports } from '../index';
import { segment } from './fixtures';

describe('Time field press on empty page area', () => {
  it('leaves no segment focused, and the press keeps its default', async () => {
    await render(`<cck-time-field aria-label="At" locale="en-US" /><p>Text below</p>`, {
      imports: [...CckTimeFieldImports],
    });
    segment('hour').focus();
    expect(fireEvent.mouseDown(screen.getByText('Text below'))).toBe(true);
    expect(document.activeElement).toBe(document.body);
  });
});
