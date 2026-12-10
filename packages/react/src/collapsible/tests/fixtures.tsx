import { StrictMode, type ReactElement } from 'react';
import { Collapsible, type CollapsibleRootProps } from '../index';

/** Props of the {@link Example}: the Root props plus the extras. */
export type ExampleProps = CollapsibleRootProps & {
  readonly forceMount?: boolean;
  readonly indicator?: boolean;
};

/** A button, one collapsible with a link and a named field in its content, and a button after it. */
export function Example({ forceMount = false, indicator = true, ...root }: ExampleProps): ReactElement {
  return (
    <StrictMode>
      <button>before</button>
      <form aria-label="form">
        <Collapsible.Root {...root}>
          <Collapsible.Trigger>
            Details
            {indicator && <Collapsible.Indicator />}
          </Collapsible.Trigger>
          <Collapsible.Content forceMount={forceMount}>
            Orders leave in two days. <a href="#rates">Rates</a>
            <input name="note" aria-label="note" />
          </Collapsible.Content>
        </Collapsible.Root>
      </form>
      <button>after</button>
    </StrictMode>
  );
}

/** A running CSS animation of 300 ms as `getAnimations()` returns it: the exit animation presence waits for. */
export function cssAnimation(finished: Promise<unknown>): Animation {
  return {
    finished,
    animationName: 'exit',
    playState: 'running',
    effect: { getComputedTiming: () => ({ endTime: 300 }) },
  } as unknown as Animation;
}

/** The content element of the document: the one the trigger controls. */
export function contentOf(trigger: HTMLElement): HTMLElement {
  const content = document.getElementById(trigger.getAttribute('aria-controls') ?? '');
  if (content === null) throw new Error('no content for the trigger');
  return content;
}
