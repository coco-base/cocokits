// @vitest-environment jsdom
import { renderToString } from 'react-dom/server';
import { act, cleanup, render } from '@testing-library/react';
import { useEffect, useRef, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useFormParticipation, type FormParticipationBinding } from '../src/index';
import { must, nextTask, wrappers } from './helpers';

let latest: FormParticipationBinding | undefined;

interface ProbeProps {
  readonly model: string;
  readonly disabled: boolean;
  readonly onReset?: (event: Event) => void;
  /** Whether the component that owns the input is rendered; the form stays either way. */
  readonly input?: boolean;
  /** Another key gives the same component a new input. */
  readonly inputKey?: string | undefined;
}

/** The input and its hook; unmounting it leaves the surrounding form in the document. */
function Control({
  model,
  onReset,
  inputKey,
}: Pick<ProbeProps, 'model' | 'inputKey'> & { readonly onReset?: ((event: Event) => void) | undefined }): ReactElement {
  const ref = useRef<HTMLInputElement>(null);
  const state = useFormParticipation({ elementRef: ref, getValue: () => model, onReset });
  useEffect(() => {
    latest = state;
  });
  return (
    <input
      key={inputKey}
      ref={ref}
      defaultValue="start"
      data-fieldset-disabled={String(state.fieldsetDisabled)}
      data-submitted={String(state.submitted)}
    />
  );
}

function Probe({ model, onReset, disabled, input = true, inputKey }: ProbeProps): ReactElement {
  return (
    <form>
      <fieldset disabled={disabled}>
        {input ? <Control model={model} onReset={onReset} inputKey={inputKey} /> : null}
      </fieldset>
    </form>
  );
}

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
  latest = undefined;
});

describe.each(wrappers)('useFormParticipation ($name)', ({ wrap }) => {
  it('starts false and follows the fieldset', async () => {
    const view = render(wrap(<Probe model="m" disabled={false} />));
    expect(latest?.fieldsetDisabled).toBe(false);
    view.rerender(wrap(<Probe model="m" disabled />));
    await act(nextTask);
    expect(latest?.fieldsetDisabled).toBe(true);
    view.rerender(wrap(<Probe model="m" disabled={false} />));
    await act(nextTask);
    expect(latest?.fieldsetDisabled).toBe(false);
  });

  it('syncValue writes the latest model value', () => {
    const view = render(wrap(<Probe model="one" disabled={false} />));
    const input = must(view.container.querySelector('input'));
    act(() => latest?.syncValue());
    expect(input.value).toBe('one');
    view.rerender(wrap(<Probe model="two" disabled={false} />));
    act(() => latest?.syncValue());
    expect(input.value).toBe('two');
  });

  it('reports a submit, and a reset calls the latest onReset once, syncs and clears submitted', async () => {
    const first = vi.fn();
    const second = vi.fn();
    const view = render(wrap(<Probe model="m" disabled={false} onReset={first} />));
    view.rerender(wrap(<Probe model="m" disabled={false} onReset={second} />));
    const form = must(view.container.querySelector('form'));
    form.addEventListener('submit', (event) => {
      event.preventDefault();
    });
    act(() => {
      form.requestSubmit();
    });
    expect(latest?.submitted).toBe(true);
    const input = must(view.container.querySelector('input'));
    input.value = 'typed';
    act(() => {
      form.reset();
    });
    await act(nextTask);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledTimes(1);
    expect(input.value).toBe('m');
    expect(latest?.submitted).toBe(false);
  });

  it('clearSubmitted clears submitted without a reset, and the next submit sets it again', () => {
    const view = render(wrap(<Probe model="m" disabled={false} />));
    const form = must(view.container.querySelector('form'));
    form.addEventListener('submit', (event) => {
      event.preventDefault();
    });
    act(() => {
      form.requestSubmit();
    });
    expect(latest?.submitted).toBe(true);
    act(() => {
      latest?.clearSubmitted();
    });
    expect(latest?.submitted).toBe(false);
    expect(must(view.container.querySelector('input')).value).toBe('start');
    act(() => {
      form.requestSubmit();
    });
    expect(latest?.submitted).toBe(true);
  });

  it('follows a new input of the same component, and creates nothing when the input stays', async () => {
    const onReset = vi.fn();
    const view = render(wrap(<Probe model="m" disabled={false} onReset={onReset} />));
    const old = must(view.container.querySelector('input'));
    const added = vi.spyOn(document, 'addEventListener');
    view.rerender(wrap(<Probe model="n" disabled={false} onReset={onReset} />));
    expect(added).not.toHaveBeenCalled();
    view.rerender(wrap(<Probe model="n" disabled={false} onReset={onReset} inputKey="new" />));
    const input = must(view.container.querySelector('input'));
    expect(input).not.toBe(old);
    const form = must(input.form);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
    });
    act(() => {
      form.requestSubmit();
    });
    expect(latest?.submitted).toBe(true);
    input.value = 'typed';
    await act(async () => {
      form.reset();
      await nextTask();
    });
    expect(onReset).toHaveBeenCalledTimes(1);
    expect(latest?.submitted).toBe(false);
    expect(input.value).toBe('n');
    view.rerender(wrap(<Probe model="n" disabled onReset={onReset} inputKey="new" />));
    await act(nextTask);
    expect(latest?.fieldsetDisabled).toBe(true);
    const removed = vi.spyOn(document, 'removeEventListener');
    view.unmount();
    expect(removed.mock.calls.map(([type]) => type)).toEqual(expect.arrayContaining(['reset', 'submit']));
  });

  it('removes its listeners when the input unmounts while the form stays in the document', async () => {
    const onReset = vi.fn();
    const view = render(wrap(<Probe model="m" disabled={false} onReset={onReset} />));
    const form = must(view.container.querySelector('form'));
    const syncValue = latest?.syncValue;
    const removed = vi.spyOn(document, 'removeEventListener');
    view.rerender(wrap(<Probe model="m" disabled={false} onReset={onReset} input={false} />));
    expect(removed.mock.calls.map(([type]) => type)).toEqual(expect.arrayContaining(['reset', 'submit']));
    expect(form.isConnected).toBe(true);
    expect(form.querySelector('input')).toBeNull();
    form.reset();
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await nextTask();
    expect(onReset).not.toHaveBeenCalled();
    expect(() => syncValue?.()).not.toThrow();
  });
});

describe('useFormParticipation on the server', () => {
  it('renders the starting values and creates nothing', () => {
    const onReset = vi.fn();
    const html = renderToString(<Probe model="m" disabled onReset={onReset} />);
    expect(html).toContain('<fieldset disabled=""');
    expect(html).toContain('data-fieldset-disabled="false"');
    expect(html).toContain('data-submitted="false"');
    expect(onReset).not.toHaveBeenCalled();
  });
});
