// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { ReactElement } from 'react';
import { Collapsible } from '../index';
import { PLACES, containerIn, findIn, type Place } from '../../internal/tests/root-places';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

function Example({ open }: { readonly open: boolean }): ReactElement {
  return (
    <Collapsible.Root open={open}>
      <Collapsible.Trigger>Title</Collapsible.Trigger>
      <Collapsible.Content>
        <button id="inside">Inside</button>
      </Collapsible.Content>
    </Collapsible.Root>
  );
}

describe.each(PLACES)('A collapsible in roots $modes', ({ modes }) => {
  it('moves the focus to the trigger when code closes the content that holds it', () => {
    const container = containerIn(modes);
    const { rerender } = render(<Example open />, { container });
    const root = container.getRootNode() as Place;
    const inside = findIn(root, '#inside');
    inside.focus();
    expect(root.activeElement).toBe(inside);
    rerender(<Example open={false} />);
    expect(root.activeElement).toBe(findIn(root, '.cck-collapsible__trigger'));
  });
});
