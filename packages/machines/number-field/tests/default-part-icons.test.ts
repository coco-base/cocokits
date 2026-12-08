import { baseIcons, defaultPartIcons } from '@cocokits/icons';
import { describe, expect, it } from 'vitest';

describe('default part icons of the Number field', () => {
  it('shows a plus on the increase button and a minus on the decrease button', () => {
    expect(defaultPartIcons['number-field']).toEqual({ increment: 'plus', decrement: 'minus' });
  });

  it('names base icons that exist', () => {
    for (const name of Object.values(defaultPartIcons['number-field'])) expect(Object.keys(baseIcons)).toContain(name);
  });
});
