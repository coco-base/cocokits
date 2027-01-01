// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { Fragment, isValidElement, type ReactElement, type ReactNode } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { useAsyncData } from '../src/index';
import { nextTask, wrappers } from './helpers';

interface ListHostProps {
  readonly items?: readonly string[] | Promise<readonly string[]> | undefined;
  readonly loading?: boolean | undefined;
  readonly loadingView?: ReactNode;
}

/** Whether React draws nothing for the node. A Fragment is read through. */
function isEmptyNode(node: ReactNode): boolean {
  if (Array.isArray(node)) return node.every((child: ReactNode) => isEmptyNode(child));
  if (isValidElement<{ readonly children?: ReactNode }>(node))
    return node.type === Fragment && isEmptyNode(node.props.children);
  return node === undefined || node === null || typeof node === 'boolean' || node === '';
}

/** A list with the loading view of the components: after the rows, the prop or else the default. */
function ListHost({ items, loading: loadingProp, loadingView }: ListHostProps): ReactElement {
  const { data, loading } = useAsyncData({ input: items, loading: loadingProp });
  const view =
    loadingView !== undefined ? (
      loadingView
    ) : (
      <>
        <span className="cck-host__loading-indicator" aria-hidden="true" />
        Loading…
      </>
    );
  return (
    <div className="cck-host" data-loading={loading ? '' : undefined}>
      {data?.map((item) => (
        <p key={item}>{item}</p>
      ))}
      {loading && !isEmptyNode(view) ? <div className="cck-host__loading-view">{view}</div> : null}
    </div>
  );
}

const pending = new Promise<readonly string[]>(() => undefined);
const host = (): Element | null => document.querySelector('.cck-host');
const loadingView = (): Element | null => document.querySelector('.cck-host__loading-view');
const indicator = (): Element | null => document.querySelector('.cck-host__loading-indicator');

afterEach(cleanup);

describe.each(wrappers)('the loading view of a host ($name)', ({ wrap }) => {
  it.each([
    { title: 'no loadingView', node: <ListHost items={pending} /> },
    { title: 'loadingView undefined', node: <ListHost items={pending} loadingView={undefined} /> },
  ])('shows the default view for $title', ({ node }) => {
    render(wrap(node));
    expect(host()?.hasAttribute('data-loading')).toBe(true);
    expect(loadingView()?.textContent).toBe('Loading…');
    expect(loadingView()?.contains(indicator())).toBe(true);
    expect(indicator()).not.toBeNull();
  });

  it.each<{ readonly title: string; readonly view: ReactNode; readonly text: string }>([
    { title: 'an element', view: <em>Please wait</em>, text: 'Please wait' },
    { title: 'a text', view: 'Please wait', text: 'Please wait' },
    { title: 'the number 0', view: 0, text: '0' },
    { title: 'a filled fragment', view: <>{null}Please wait</>, text: 'Please wait' },
  ])('shows $title in place of the default view', ({ view, text }) => {
    render(wrap(<ListHost items={pending} loadingView={view} />));
    expect(loadingView()?.textContent).toBe(text);
    expect(indicator()).toBeNull();
  });

  it.each<{ readonly title: string; readonly view: ReactNode }>([
    { title: 'null', view: null },
    { title: 'false', view: false },
    { title: 'an empty fragment', view: <></> },
  ])('renders no loading view element for $title, and still counts as loading', ({ view }) => {
    render(wrap(<ListHost items={pending} loadingView={view} />));
    expect(host()?.hasAttribute('data-loading')).toBe(true);
    expect(loadingView()).toBeNull();
    expect(indicator()).toBeNull();
  });

  it('shows the view after the kept rows on a reload, and removes it when the new rows are there', async () => {
    let resolve: (rows: readonly string[]) => void = () => undefined;
    const next = new Promise<readonly string[]>((onResolve) => {
      resolve = onResolve;
    });
    const view = render(wrap(<ListHost items={['Berlin', 'Paris']} />));
    expect(host()?.textContent).toBe('BerlinParis');
    expect(loadingView()).toBeNull();

    view.rerender(wrap(<ListHost items={next} />));
    expect(host()?.textContent).toBe('BerlinParisLoading…');
    expect(host()?.lastElementChild).toBe(loadingView());

    await act(async () => {
      resolve(['Rome']);
      await nextTask();
    });
    expect(host()?.textContent).toBe('Rome');
    expect(loadingView()).toBeNull();
  });
});
