import { Fragment, type ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { isEmptyNode } from '../src/index';

const Nothing = (): null => null;

describe('isEmptyNode', () => {
  it.each<{ readonly title: string; readonly node: ReactNode }>([
    { title: 'undefined', node: undefined },
    { title: 'null', node: null },
    { title: 'false', node: false },
    { title: 'true', node: true },
    { title: 'an empty text', node: '' },
    { title: 'an empty array', node: [] },
    { title: 'an array of empty nodes', node: [null, false, ['']] },
    { title: 'an empty fragment', node: <></> },
    { title: 'a fragment with a key', node: <Fragment key="a" /> },
    {
      title: 'fragments of empty nodes',
      node: (
        <>
          {null}
          <>{false}</>
        </>
      ),
    },
  ])('is true for $title', ({ node }) => {
    expect(isEmptyNode(node)).toBe(true);
  });

  it.each<{ readonly title: string; readonly node: ReactNode }>([
    { title: 'a text', node: 'Loading' },
    { title: 'the number 0', node: 0 },
    { title: 'an element', node: <span /> },
    { title: 'an array with one text', node: [null, 'Loading'] },
    { title: 'a fragment with one element', node: <>{[null, <b key="b" />]}</> },
    { title: 'a component that draws nothing', node: <Nothing /> },
  ])('is false for $title', ({ node }) => {
    expect(isEmptyNode(node)).toBe(false);
  });
});
