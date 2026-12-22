// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from '@testing-library/react';
import { useLayoutEffect, type ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { useListPresence } from '../use-list-presence';

afterEach(() => {
  cleanup();
  Reflect.deleteProperty(HTMLElement.prototype, 'getAnimations');
});

function List({ open }: { readonly open: boolean }): ReactElement {
  const { contentRef, mounted, setMounted, keepMounted } = useListPresence(open);
  useLayoutEffect(() => {
    setMounted(keepMounted);
  }, [setMounted, keepMounted]);
  return (
    <div>
      <span data-testid="mounted">{String(mounted)}</span>
      {keepMounted ? <div ref={contentRef} data-testid="list" /> : null}
    </div>
  );
}

const animation = (finished: Promise<unknown>): Animation =>
  ({
    finished,
    animationName: 'exit',
    playState: 'running',
    effect: { getComputedTiming: () => ({ endTime: 300 }) },
  }) as unknown as Animation;

describe('useListPresence', () => {
  it('renders the list while open and reports it as in the document', () => {
    render(<List open />);
    expect(screen.getByTestId('list')).toBeTruthy();
    expect(screen.getByTestId('mounted').textContent).toBe('true');
  });

  it('removes the list at once when it closes and nothing animates', () => {
    const view = render(<List open />);
    view.rerender(<List open={false} />);
    expect(screen.queryByTestId('list')).toBeNull();
    expect(screen.getByTestId('mounted').textContent).toBe('false');
  });

  it('keeps the list in the document until the exit animation ends', async () => {
    const view = render(<List open />);
    let finish: () => void = () => undefined;
    const finished = new Promise<void>((resolve) => {
      finish = resolve;
    });
    Object.defineProperty(screen.getByTestId('list'), 'getAnimations', {
      value: () => [animation(finished)],
      configurable: true,
    });
    view.rerender(<List open={false} />);
    expect(screen.getByTestId('list')).toBeTruthy();
    expect(screen.getByTestId('mounted').textContent).toBe('true');
    await act(async () => {
      finish();
      await finished;
    });
    await waitFor(() => {
      expect(screen.queryByTestId('list')).toBeNull();
    });
    expect(screen.getByTestId('mounted').textContent).toBe('false');
  });
});
