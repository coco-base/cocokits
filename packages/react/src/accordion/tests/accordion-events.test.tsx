// @vitest-environment jsdom
import { act, cleanup, render, screen } from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { Accordion, type AccordionRootProps } from '../index';

afterEach(cleanup);

interface ListProps {
  readonly names?: readonly string[];
  readonly multiple?: boolean;
  readonly collapsible?: boolean;
  readonly value?: string | readonly string[];
  readonly defaultValue?: string | readonly string[];
  readonly onValueChange?: (value: string | readonly string[]) => void;
}

function List({ names = ['a', 'b', 'c'], multiple = true, ...root }: ListProps): ReactElement {
  return (
    <StrictMode>
      <Accordion.Root {...({ type: multiple ? 'multiple' : 'single', ...root } as AccordionRootProps)}>
        {names.map((name) => (
          <Accordion.Item key={name} value={name}>
            <Accordion.Header>
              <Accordion.Trigger>{name}</Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Content>{name} body</Accordion.Content>
          </Accordion.Item>
        ))}
      </Accordion.Root>
    </StrictMode>
  );
}

const trigger = (name: string): HTMLElement => screen.getByRole('button', { name });
const openNames = (): string[] =>
  screen
    .getAllByRole('button')
    .filter((element) => element.getAttribute('aria-expanded') === 'true')
    .map((element) => element.textContent);

describe('Accordion, what the parent writes is not reported', () => {
  it.each([
    { name: 'in the order of the items', value: ['a', 'c'], multiple: true, open: ['a', 'c'] },
    { name: 'in another order', value: ['c', 'a'], multiple: true, open: ['a', 'c'] },
    { name: 'with a value of no item', value: ['x', 'a'], multiple: true, open: ['a'] },
    { name: 'in single mode', value: 'b', multiple: false, open: ['b'] },
  ])('starts open from the value $name, without a report', ({ value, multiple, open }) => {
    const changes: unknown[] = [];
    render(<List value={value} multiple={multiple} onValueChange={(next) => changes.push(next)} />);
    expect(openNames()).toEqual(open);
    expect(changes).toEqual([]);
  });

  it('reports nothing when the value, its order or the items change', () => {
    const changes: unknown[] = [];
    const onValueChange = (next: unknown): void => void changes.push(next);
    const { rerender } = render(<List value={['a']} onValueChange={onValueChange} />);
    const value = ['b', 'c'];
    rerender(<List value={value} onValueChange={onValueChange} />);
    expect(openNames()).toEqual(['b', 'c']);
    rerender(<List value={['c', 'b']} onValueChange={onValueChange} />);
    expect(openNames()).toEqual(['b', 'c']);
    rerender(<List names={['c', 'b', 'a']} value={value} onValueChange={onValueChange} />);
    expect(openNames()).toEqual(['c', 'b']);
    expect(changes).toEqual([]);
  });

  it('reports nothing when an open item leaves, and it is open again when it comes back', () => {
    const changes: unknown[] = [];
    const onValueChange = (next: unknown): void => void changes.push(next);
    const value = ['a', 'c'];
    const { rerender } = render(<List value={value} onValueChange={onValueChange} />);
    rerender(<List names={['a', 'b']} value={value} onValueChange={onValueChange} />);
    expect(openNames()).toEqual(['a']);
    rerender(<List value={value} onValueChange={onValueChange} />);
    expect(openNames()).toEqual(['a', 'c']);
    expect(changes).toEqual([]);
  });

  it('opens an item that comes late and that the value names, without a report', () => {
    const changes: unknown[] = [];
    const onValueChange = (next: unknown): void => void changes.push(next);
    const value = ['c'];
    const { rerender } = render(<List names={['a', 'b']} value={value} onValueChange={onValueChange} />);
    expect(openNames()).toEqual([]);
    rerender(<List value={value} onValueChange={onValueChange} />);
    expect(openNames()).toEqual(['c']);
    expect(changes).toEqual([]);
  });
});

describe('Accordion, two clicks before a render', () => {
  const rows = [
    { name: 'multiple, two items', multiple: true, clicks: ['a', 'b'], changes: [['a'], ['a', 'b']], open: ['a', 'b'] },
    { name: 'multiple, one item twice', multiple: true, clicks: ['a', 'a'], changes: [['a'], []], open: [] },
    { name: 'single, two items', multiple: false, clicks: ['a', 'b'], changes: ['a', 'b'], open: ['b'] },
    { name: 'single, one item twice', multiple: false, clicks: ['a', 'a'], changes: ['a'], open: ['a'] },
    {
      name: 'single and collapsible, one item twice',
      multiple: false,
      collapsible: true,
      clicks: ['a', 'a'],
      changes: ['a', ''],
      open: [],
    },
  ];
  it.each(rows)('$name: each click is reported once, from the newest state', (row) => {
    const changes: unknown[] = [];
    const extra = row.collapsible === true ? { collapsible: true } : {};
    render(<List multiple={row.multiple} {...extra} onValueChange={(next) => changes.push(next)} />);
    act(() => {
      for (const name of row.clicks) trigger(name).click();
    });
    expect(openNames()).toEqual(row.open);
    expect(changes).toEqual(row.changes);
  });

  it('reports the same item again when it opens, closes and opens', () => {
    const changes: unknown[] = [];
    render(<List multiple={false} collapsible onValueChange={(next) => changes.push(next)} />);
    for (let click = 0; click < 3; click += 1) {
      act(() => {
        trigger('a').click();
      });
    }
    expect(openNames()).toEqual(['a']);
    expect(changes).toEqual(['a', '', 'a']);
  });
});

describe('Accordion, a parent that refuses a change', () => {
  it('starts the next click from the value that the parent keeps', () => {
    const changes: unknown[] = [];
    render(<List value={[]} onValueChange={(next) => changes.push(next)} />);
    for (const name of ['a', 'b']) {
      act(() => {
        trigger(name).click();
      });
    }
    expect(openNames()).toEqual([]);
    expect(changes).toEqual([['a'], ['b']]);
  });
});
