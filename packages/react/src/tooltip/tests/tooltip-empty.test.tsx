// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { Fragment, StrictMode, useState, type ReactElement, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Tooltip } from '../index';
import { elapse, isOpen, reasons, setup, stubTopLayer, trigger } from './fixtures';

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame'] });
  // Testing Library finds the fake clock through a `jest` global.
  Reflect.set(globalThis, 'jest', { advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms) });
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  Reflect.deleteProperty(globalThis, 'jest');
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const onOpenChange = vi.fn();
beforeEach(() => {
  onOpenChange.mockClear();
});

function Example({ defaultOpen, content }: { readonly defaultOpen?: boolean; readonly content: ReactNode }) {
  return (
    <StrictMode>
      <Tooltip.Root defaultOpen={defaultOpen} onOpenChange={onOpenChange} delayDuration={100}>
        <Tooltip.Trigger aria-label="Copy link">Copy</Tooltip.Trigger>
        {content}
      </Tooltip.Root>
    </StrictMode>
  );
}

describe('a Tooltip.Content with nothing to show', () => {
  it.each([
    { name: 'null', children: null },
    { name: 'an empty text', children: '' },
    { name: 'spaces', children: '  ' },
    { name: 'a false condition', children: [false, null] },
  ])('never opens for the user, and reports nothing: $name', async ({ children }) => {
    const user = setup();
    render(<Example content={<Tooltip.Content>{children}</Tooltip.Content>} />);
    await user.tab();
    elapse(200);
    await user.hover(trigger());
    elapse(200);
    expect(isOpen()).toBe(false);
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('drops a pending opening when the text goes', async () => {
    const user = setup();
    const { rerender } = render(<Example content={<Tooltip.Content>Hi</Tooltip.Content>} />);
    await user.hover(trigger());
    rerender(<Example content={<Tooltip.Content>{null}</Tooltip.Content>} />);
    elapse(200);
    rerender(<Example content={<Tooltip.Content>Hi</Tooltip.Content>} />);
    elapse(200);
    expect(isOpen()).toBe(false);
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe('a Tooltip.Content that has something to show', () => {
  it.each([
    { name: 'an element', content: <Tooltip.Content>{<b>Hi</b>}</Tooltip.Content> },
    { name: 'the number 0', content: <Tooltip.Content>{0}</Tooltip.Content> },
    { name: 'its own render', content: <Tooltip.Content render={<p>Hi</p>} /> },
    { name: 'HTML', content: <Tooltip.Content dangerouslySetInnerHTML={{ __html: '<b>Hi</b>' }} /> },
  ])('opens: $name', ({ content }) => {
    render(<Example defaultOpen content={content} />);
    expect(isOpen()).toBe(true);
    expect(onOpenChange).not.toHaveBeenCalled();
  });
});

describe.each([{ Mode: Fragment }, { Mode: StrictMode }])('a Tooltip.Content rendered only while open', ({ Mode }) => {
  it('opens and closes', async () => {
    function Parent(): ReactElement {
      const [open, setOpen] = useState(false);
      return (
        <Tooltip.Root
          open={open}
          onOpenChange={(next, details) => {
            setOpen(next);
            onOpenChange(next, details);
          }}
        >
          <Tooltip.Trigger aria-label="Copy link">Copy</Tooltip.Trigger>
          {open && <Tooltip.Content>Hi</Tooltip.Content>}
        </Tooltip.Root>
      );
    }
    const user = setup();
    render(
      <Mode>
        <Parent />
      </Mode>,
    );
    await user.tab();
    expect(isOpen()).toBe(true);
    act(() => {
      screen.getByRole('button').blur();
    });
    expect(isOpen()).toBe(false);
    expect(reasons(onOpenChange)).toEqual([
      [true, 'focus'],
      [false, 'blur'],
    ]);
  });
});
