// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { createRef, type ReactElement, type Ref } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderElement } from '../render-element';
import { usePartProps } from '../use-part-props';

afterEach(cleanup);

interface TestRenderProps {
  readonly 'data-own'?: string;
  readonly role?: string;
  readonly id?: string;
  readonly ref?: Ref<HTMLElement>;
}

interface PartProps {
  readonly rest?: Record<string, unknown>;
  readonly ref?: Ref<HTMLElement>;
  readonly internalRef?: Ref<HTMLElement>;
  readonly render?: ReactElement;
}

function Part({ rest = {}, ref, internalRef, render }: PartProps): ReactElement {
  const props = usePartProps<TestRenderProps>({
    ours: { 'data-own': 'yes', role: 'listbox' },
    rest,
    reserved: ['role'],
    ref,
    render,
    internalRef,
  });
  return renderElement(render, 'div', props, {});
}

describe('usePartProps', () => {
  it('puts the part props under the consumer props', () => {
    const view = render(<Part rest={{ id: 'mine', 'data-own': 'consumer' }} />);
    const element = view.container.firstElementChild;
    expect(element?.getAttribute('id')).toBe('mine');
    expect(element?.getAttribute('data-own')).toBe('consumer');
  });

  it('does not let a consumer value replace a reserved attribute', () => {
    const view = render(<Part rest={{ role: 'button' }} />);
    expect(view.container.firstElementChild?.getAttribute('role')).toBe('listbox');
  });

  it('merges the consumer ref, the render element ref and the internal ref', () => {
    const consumer = createRef<HTMLElement>();
    const internal = vi.fn();
    const own = createRef<HTMLElement>();
    const view = render(<Part ref={consumer} internalRef={internal} render={<section ref={own} />} />);
    const element = view.container.firstElementChild;
    expect(element?.tagName).toBe('SECTION');
    expect(consumer.current).toBe(element);
    expect(own.current).toBe(element);
    expect(internal).toHaveBeenCalledWith(element);
  });
});
