import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CckTimeFieldImports } from '../index';
import { must, segment } from './fixtures';

const imports = [...CckTimeFieldImports];
const field = `<cck-time-field aria-label="At" locale="en-US" />`;
const root = (): HTMLElement => screen.getByRole('group', { name: 'At' });
const literal = (): HTMLElement => must(root().querySelector<HTMLElement>('[data-type="literal"]'));

describe('Time field press', () => {
  it('leaves no segment focused after a press outside the field', async () => {
    await render(`${field}<p>Text below</p>`, { imports });
    segment('hour').focus();
    await userEvent.click(screen.getByText('Text below'));
    expect(document.activeElement).toBe(document.body);
  });

  it.each([
    { name: 'the padding, from nothing', target: root, from: null, markup: field },
    { name: 'the padding, from the second segment', target: root, from: 'minute', markup: field },
    { name: 'a literal, from nothing', target: literal, from: null, markup: field },
    {
      name: 'a literal, from the second segment, in a parent that stops the event',
      target: literal,
      from: 'minute',
      markup: `<div (mousedown)="$event.stopPropagation()">${field}</div>`,
    },
  ])('focuses the first segment and is not leaving: $name', async ({ target, from, markup }) => {
    const { fixture } = await render(markup, { imports });
    if (from !== null) segment(from).focus();
    await userEvent.click(target());
    await fixture.whenStable();
    expect(document.activeElement).toBe(segment('hour'));
    expect(root().hasAttribute('data-touched')).toBe(false);
  });
});
