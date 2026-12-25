import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckLabelImports } from '@cocokits/angular/label';
import { fireEvent, render, screen } from '@testing-library/angular';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CckDateFieldImports } from '../index';
import { must, segment } from './fixtures';

const imports = [...CckDateFieldImports, ...CckFormFieldImports, ...CckLabelImports];
const template = `<cck-form-field><label cckLabel>Day</label><cck-date-field locale="en-US" /></cck-form-field>
  <p>Text below</p><button type="button">Other</button>`;

const root = (): HTMLElement => screen.getByRole('group', { name: 'Day' });

describe('Date field press on empty page area', () => {
  afterEach(() => {
    Reflect.deleteProperty(document, 'caretPositionFromPoint');
  });

  it('leaves no segment focused and no data-focused, and the press keeps its default', async () => {
    await render(template, { imports });
    segment('month').focus();
    await vi.waitFor(() => {
      expect(root().hasAttribute('data-focused')).toBe(true);
    });
    expect(fireEvent.mouseDown(screen.getByText('Text below'))).toBe(true);
    await vi.waitFor(() => {
      expect(root().hasAttribute('data-focused')).toBe(false);
    });
    expect(document.activeElement).toBe(document.body);
  });

  it('prevents a press whose caret would go into a segment, also with no segment focused', async () => {
    await render(template, { imports });
    // jsdom places no caret: this says where the browser would put it.
    Object.defineProperty(document, 'caretPositionFromPoint', {
      configurable: true,
      value: () => ({ offsetNode: segment('month'), offset: 0 }),
    });
    expect(fireEvent.mouseDown(screen.getByText('Text below'))).toBe(false);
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
