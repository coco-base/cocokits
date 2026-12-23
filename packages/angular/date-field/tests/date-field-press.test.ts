import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckLabelImports } from '@cocokits/angular/label';
import { fireEvent, render, screen } from '@testing-library/angular';
import { describe, expect, it, vi } from 'vitest';
import { CckDateFieldImports } from '../index';
import { must, segment } from './fixtures';

const imports = [...CckDateFieldImports, ...CckFormFieldImports, ...CckLabelImports];
const template = `<cck-form-field><label cckLabel>Day</label><cck-date-field locale="en-US" /></cck-form-field>
  <p>Text below</p><button type="button">Other</button>`;

const root = (): HTMLElement => screen.getByRole('group', { name: 'Day' });

describe('Date field press on empty page area', () => {
  it('leaves no segment focused and no data-focused', async () => {
    await render(template, { imports });
    segment('month').focus();
    await vi.waitFor(() => {
      expect(root().hasAttribute('data-focused')).toBe(true);
    });
    expect(fireEvent.mouseDown(screen.getByText('Text below'))).toBe(false);
    await vi.waitFor(() => {
      expect(root().hasAttribute('data-focused')).toBe(false);
    });
    expect(document.activeElement).toBe(document.body);
  });

  it.each([
    { name: 'a segment', target: () => segment('day') },
    { name: 'a literal', target: () => must(root().querySelector('[data-type="literal"]')) },
    { name: 'something focusable', target: () => screen.getByRole('button', { name: 'Other' }) },
    { name: 'the box of the Form field', target: () => must(root().parentElement) },
  ])('leaves a press on $name alone', async ({ target }) => {
    await render(template, { imports });
    segment('month').focus();
    fireEvent.mouseDown(target());
    expect(document.activeElement).toBe(segment('month'));
  });
});
