// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { ReactElement } from 'react';
import { Accordion } from '../index';
import { PLACES, containerIn, findIn, type Place } from '../../internal/tests/root-places';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

function Example({ open }: { readonly open: boolean }): ReactElement {
  return (
    <Accordion.Root type="single" collapsible value={open ? 'a' : ''}>
      <Accordion.Item value="a">
        <Accordion.Header>
          <Accordion.Trigger>Title</Accordion.Trigger>
        </Accordion.Header>
        <Accordion.Content>
          <button id="inside">Inside</button>
        </Accordion.Content>
      </Accordion.Item>
    </Accordion.Root>
  );
}

describe.each(PLACES)('An accordion in roots $modes', ({ modes }) => {
  it('moves the focus to the trigger when code closes the content that holds it', () => {
    const container = containerIn(modes);
    const { rerender } = render(<Example open />, { container });
    const root = container.getRootNode() as Place;
    const inside = findIn(root, '#inside');
    inside.focus();
    expect(root.activeElement).toBe(inside);
    rerender(<Example open={false} />);
    expect(root.activeElement).toBe(findIn(root, '.cck-accordion__trigger'));
  });
});
