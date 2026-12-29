// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Popover } from '../index';
import { stubTopLayer } from './fixtures';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

type Own = string | null | undefined;

function view(props: Record<string, Own>): ReactElement {
  return (
    <Popover.Root defaultOpen>
      <Popover.Trigger>Open</Popover.Trigger>
      <Popover.Content {...props}>
        <Popover.Title>Title</Popover.Title>
        <Popover.Description>Text</Popover.Description>
      </Popover.Content>
    </Popover.Root>
  );
}
const own = (value: Own): Record<string, Own> => ({ 'aria-labelledby': value, 'aria-describedby': value });
const references = (): (string | null)[] => {
  const element = screen.getByRole('dialog');
  return [element.getAttribute('aria-labelledby'), element.getAttribute('aria-describedby')];
};
const partIds = (): string[] => [screen.getByText('Title').id, screen.getByText('Text').id];

describe("the author's own ids on Popover.Content", () => {
  it('win over the Title and the Description, and the parts are used again without them', () => {
    const { rerender } = render(view({}));
    expect(references()).toEqual(partIds());
    for (const value of ['name', 'changed', undefined, 'again', null, 'again', '']) {
      rerender(view(own(value)));
      expect(references()).toEqual(value ? [value, value] : partIds());
    }
    rerender(view(own('name')));
    rerender(view({}));
    expect(references()).toEqual(partIds());
  });

  it('keep the Title in front of an aria-label', () => {
    render(view({ 'aria-label': 'Label' }));
    expect(screen.getByRole('dialog', { name: 'Title' }).getAttribute('aria-label')).toBe('Label');
    expect(references()).toEqual(partIds());
  });
});
