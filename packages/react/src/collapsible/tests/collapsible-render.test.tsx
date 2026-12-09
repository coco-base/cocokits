// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Collapsible, type CollapsibleRenderProps } from '../index';

afterEach(cleanup);

const withTrigger = (trigger: ReactElement): ReactElement => (
  <Collapsible.Root>
    {trigger}
    <Collapsible.Content>text</Collapsible.Content>
  </Collapsible.Root>
);

describe('Collapsible nativeButton={false}', () => {
  const link = withTrigger(
    <Collapsible.Trigger nativeButton={false} render={<div />}>
      Details
    </Collapsible.Trigger>,
  );

  it('gives a non-native trigger the role, tabindex and aria-disabled in place of disabled', () => {
    render(
      <Collapsible.Root disabled>
        <Collapsible.Trigger nativeButton={false} render={<div />}>
          Details
        </Collapsible.Trigger>
        <Collapsible.Content>text</Collapsible.Content>
      </Collapsible.Root>,
    );
    const element = screen.getByRole('button', { name: 'Details' });
    expect(element.tagName).toBe('DIV');
    expect(element.getAttribute('tabindex')).toBe('0');
    expect(element.getAttribute('aria-disabled')).toBe('true');
    expect(element.hasAttribute('disabled')).toBe(false);
    expect(element.hasAttribute('type')).toBe(false);
  });

  it('toggles by click, Enter and Space', async () => {
    render(link);
    const element = screen.getByRole('button', { name: 'Details' });
    expect(element.getAttribute('role')).toBe('button');
    await userEvent.click(element);
    expect(element.getAttribute('aria-expanded')).toBe('true');
    element.focus();
    await userEvent.keyboard('{Enter}');
    expect(element.getAttribute('aria-expanded')).toBe('false');
    await userEvent.keyboard(' ');
    expect(element.getAttribute('aria-expanded')).toBe('true');
  });

  it('does not toggle while disabled', async () => {
    render(
      <Collapsible.Root disabled>
        <Collapsible.Trigger nativeButton={false} render={<div />}>
          Details
        </Collapsible.Trigger>
        <Collapsible.Content>text</Collapsible.Content>
      </Collapsible.Root>,
    );
    const element = screen.getByRole('button', { name: 'Details' });
    await userEvent.click(element);
    element.focus();
    await userEvent.keyboard('{Enter}');
    expect(element.getAttribute('aria-expanded')).toBe('false');
  });

  it('logs a development error for a tag that does not match nativeButton', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      withTrigger(
        <Collapsible.Trigger nativeButton={false} render={<button />}>
          Details
        </Collapsible.Trigger>,
      ),
    );
    expect(String(error.mock.calls[0]?.[0])).toContain('Collapsible.Trigger');
    error.mockRestore();
  });
});

describe('Collapsible render', () => {
  it('replaces the root element and keeps class, state and ref', () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <Collapsible.Root render={<section />} ref={ref} defaultOpen>
        <Collapsible.Trigger>Details</Collapsible.Trigger>
        <Collapsible.Content>text</Collapsible.Content>
      </Collapsible.Root>,
    );
    expect(ref.current?.tagName).toBe('SECTION');
    expect(ref.current?.className).toBe('cck-collapsible');
    expect(ref.current?.getAttribute('data-state')).toBe('open');
  });

  it('gives the function form the merged props and the state with open', async () => {
    const seen: boolean[] = [];
    render(
      withTrigger(
        <Collapsible.Trigger
          render={(props: CollapsibleRenderProps, state) => {
            seen.push(state.open);
            return <button {...props} data-custom="1" />;
          }}
        >
          Details
        </Collapsible.Trigger>,
      ),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Details' }));
    expect(seen).toContain(false);
    expect(seen.at(-1)).toBe(true);
    const button = screen.getByRole('button', { name: 'Details' });
    expect(button.getAttribute('data-custom')).toBe('1');
    expect(button.className).toBe('cck-collapsible__trigger');
    expect(button.getAttribute('aria-expanded')).toBe('true');
  });

  it('replaces the content and the indicator elements and keeps their class and ref', () => {
    const contentRef = createRef<HTMLDivElement>();
    const indicatorRef = createRef<HTMLElement>();
    render(
      <Collapsible.Root defaultOpen>
        <Collapsible.Trigger>
          Details
          <Collapsible.Indicator render={<i />} ref={indicatorRef} />
        </Collapsible.Trigger>
        <Collapsible.Content render={<section />} ref={contentRef}>
          text
        </Collapsible.Content>
      </Collapsible.Root>,
    );
    expect(contentRef.current?.tagName).toBe('SECTION');
    expect(contentRef.current?.className).toBe('cck-collapsible__content');
    expect(contentRef.current?.id).toBe(screen.getByRole('button').getAttribute('aria-controls'));
    expect(indicatorRef.current?.tagName).toBe('I');
    expect(indicatorRef.current?.className).toBe('cck-collapsible__indicator');
  });

  it('reaches the button with ref and keeps the element that render gave', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      withTrigger(
        <Collapsible.Trigger ref={ref} render={<button className="mine" />}>
          Details
        </Collapsible.Trigger>,
      ),
    );
    expect(ref.current?.className).toBe('cck-collapsible__trigger mine');
  });
});
