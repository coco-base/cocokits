// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import type { ChipListEntry, ChipListItem } from '@cocokits/react/chip-list';
import { ChipList } from '../src/index';
import { themed } from './helpers';

afterEach(cleanup);

// The themed ChipList forwards the generic of the base, so `pnpm nx run theme-cocokits-react:typecheck` fails when a
// case below stops compiling or a `@ts-expect-error` line starts to compile.
describe('themed ChipList value types', () => {
  it('AC1 to AC3 of spec.md: a string state needs no cast, an item state is refused, an entry state compiles', () => {
    function Strings(): ReactElement {
      const [tags, setTags] = useState<readonly string[]>(['a']);
      return <ChipList aria-label="Tags" value={tags} onValueChange={setTags} />;
    }
    function MutableStrings(): ReactElement {
      const [tags, setTags] = useState<string[]>(['a']);
      return (
        <ChipList
          aria-label="Tags"
          value={tags}
          onValueChange={(next) => {
            setTags([...next]);
          }}
        />
      );
    }
    function Items(): ReactElement {
      const [tags, setTags] = useState<readonly ChipListItem[]>([{ value: 'a' }]);
      // @ts-expect-error the user can type text, so the value is not a list of items only
      return <ChipList aria-label="Tags" value={tags} onValueChange={setTags} />;
    }
    function Entries(): ReactElement {
      const [tags, setTags] = useState<readonly ChipListEntry[]>(['a', { value: 'b' }]);
      return <ChipList<ChipListEntry> aria-label="Tags" value={tags} onValueChange={setTags} />;
    }
    const { container } = render(
      themed(
        <>
          <Strings />
          <MutableStrings />
          <Items />
          <Entries />
        </>,
      ),
    );
    expect(container.querySelectorAll('.cck-chip-list')).toHaveLength(4);
  });
});
