// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Example, files, item, type FileItem } from './fixtures';

afterEach(cleanup);

const active = (): string | null => (document.activeElement as HTMLElement | null)?.dataset.testid ?? null;

const leaf = (id: string, locked = false): FileItem => ({ id, name: id, locked });
const folder = (id: string, children: readonly FileItem[], locked = false): FileItem => ({
  id,
  name: id,
  locked,
  children,
});

interface Row {
  readonly name: string;
  readonly items: readonly FileItem[];
  readonly open: readonly string[];
  readonly focus: string | null;
  readonly after: { readonly items?: readonly FileItem[]; readonly open?: readonly string[] };
  readonly expected: string | null;
}

const nested = [folder('g', [folder('p', [leaf('n'), leaf('m')]), leaf('q')]), leaf('r')];

const rows: readonly Row[] = [
  { name: 'N under P, P closed', items: nested, open: ['g', 'p'], focus: 'n', after: { open: ['g'] }, expected: 'p' },
  {
    name: 'N under P under G, G closed',
    items: nested,
    open: ['g', 'p'],
    focus: 'n',
    after: { open: [] },
    expected: 'g',
  },
  {
    name: 'N under a disabled P, P closed',
    items: [folder('g', [folder('p', [leaf('n')], true)]), leaf('r')],
    open: ['g', 'p'],
    focus: 'n',
    after: { open: ['g'] },
    expected: 'g',
  },
  {
    name: 'N under P, N removed from items',
    items: nested,
    open: ['g', 'p'],
    focus: 'n',
    after: { items: [folder('g', [folder('p', [leaf('m')]), leaf('q')]), leaf('r')] },
    expected: 'p',
  },
  {
    name: 'a root-level N removed from items',
    items: nested,
    open: [],
    focus: 'r',
    after: { items: [folder('g', [folder('p', [leaf('n')]), leaf('q')])] },
    expected: 'g',
  },
  {
    name: 'N becomes disabled',
    items: nested,
    open: ['g'],
    focus: 'q',
    after: { items: [folder('g', [folder('p', [leaf('n'), leaf('m')]), leaf('q', true)]), leaf('r')] },
    expected: 'q',
  },
  {
    name: 'other nodes are added, removed or collapsed',
    items: nested,
    open: ['g', 'p'],
    focus: 'q',
    after: { open: ['g'] },
    expected: 'q',
  },
  { name: 'an element outside the tree', items: nested, open: ['g'], focus: null, after: { open: [] }, expected: null },
  {
    name: 'the last node while items becomes empty',
    items: [leaf('only')],
    open: [],
    focus: 'only',
    after: { items: [] },
    expected: 'tree',
  },
];

describe('Tree focus when the focused node goes away', () => {
  it.each(rows)('$name', ({ items, open, focus, after, expected }) => {
    const props = { items, expandedKeys: open };
    const { rerender, container } = render(<Example strict={false} {...props} />);
    const outside = container.querySelector('button');
    if (focus === null) outside?.focus();
    else item(focus).focus();
    act(() => {
      rerender(
        <Example
          strict={false}
          {...props}
          {...(after.items ? { items: after.items } : {})}
          {...(after.open ? { expandedKeys: after.open } : {})}
        />,
      );
    });
    if (expected === 'tree') expect(document.activeElement).toBe(container.querySelector('[role="tree"]'));
    else if (expected === null) expect(document.activeElement).toBe(outside);
    else expect(active()).toBe(expected);
  });

  it('keeps the focus on the same node while the fixture is unchanged', () => {
    const { rerender } = render(<Example strict={false} items={files} />);
    item('zeta').focus();
    act(() => {
      rerender(<Example strict={false} items={files} />);
    });
    expect(active()).toBe('zeta');
  });
});
