// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen, waitFor } from '@testing-library/vue';
import { h, type VNode } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, describe, expect, it } from 'vitest';
import { Checkbox } from '../../checkbox';
import { mountView } from '../../internal/tests/mount-helpers';
import { CheckboxGroup } from '../index';

afterEach(cleanup);

/** A required group with no Form field around it. */
const page = (props: Record<string, unknown> = {}): VNode =>
  h(
    'form',
    {
      novalidate: true,
      onSubmit: (event: Event) => {
        event.preventDefault();
      },
    },
    [
      h(CheckboxGroup, { 'aria-label': 'Toppings', required: true, ...props }, () => [
        h(Checkbox, { value: 'ham' }, () => 'Ham'),
        h(Checkbox, { value: 'corn' }, () => 'Corn'),
      ]),
      h('button', { type: 'submit' }, 'send'),
      h('button', { type: 'reset' }, 'clear'),
    ],
  );

const facts = (): boolean[] =>
  ['data-invalid', 'data-touched', 'data-submitted'].map((name) => screen.getByRole('group').hasAttribute(name));
const press = (name: string): Promise<void> => userEvent.setup().click(screen.getByRole('button', { name }));

describe('CheckboxGroup facts outside a field', () => {
  it('shows data-touched once the focus has left it, and a reset clears it', async () => {
    const user = userEvent.setup();
    mountView(() => page());
    await user.tab();
    await user.tab();
    expect(facts()).toEqual([true, false, false]);
    await user.tab();
    expect(facts()).toEqual([true, true, false]);
    await press('clear');
    await waitFor(() => {
      expect(facts()).toEqual([true, false, false]);
    });
  });

  it('shows data-submitted after a submit of the form, and a reset clears it', async () => {
    mountView(() => page());
    await press('send');
    expect(facts()).toEqual([true, false, true]);
    await press('clear');
    await waitFor(() => {
      expect(facts()).toEqual([true, false, false]);
    });
  });

  it('shows a passed touched and submitted, also on the server', async () => {
    const html = await renderToString(page({ touched: true, submitted: true }));
    const root = /<div\b[^>]*role="group"[^>]*>/.exec(html)?.[0] ?? '';
    expect(root).toMatch(/\sdata-touched(?=[\s>=])/);
    expect(root).toMatch(/\sdata-submitted(?=[\s>=])/);
  });
});
