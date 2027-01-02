// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { Tabs } from '../index';
import { selectedTabs, tab } from './fixtures';

afterEach(cleanup);

interface ListProps {
  readonly tabs: readonly string[];
  readonly value?: string;
  readonly defaultValue?: string;
  readonly onValueChange?: (value: string) => void;
}

function List({ tabs, ...root }: ListProps): ReactElement {
  return (
    <StrictMode>
      <Tabs.Root {...root}>
        <Tabs.List aria-label="Tabs">
          {tabs.map((name) => (
            <Tabs.Trigger key={name} value={name}>
              {name}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        {tabs.map((name) => (
          <Tabs.Content key={name} value={name}>
            {name} panel
          </Tabs.Content>
        ))}
      </Tabs.Root>
    </StrictMode>
  );
}

function collect(): { changes: string[]; onValueChange: (value: string) => void } {
  const changes: string[] = [];
  return { changes, onValueChange: (value) => void changes.push(value) };
}

describe('Tabs, two selections before a render', () => {
  it.each([
    { name: 'two other tabs', clicks: ['b', 'c'], selected: 'c' },
    { name: 'back to the first tab', clicks: ['b', 'a'], selected: 'a' },
  ])('reports each click once: $name', ({ clicks, selected }) => {
    const { changes, onValueChange } = collect();
    render(<List tabs={['a', 'b', 'c']} defaultValue="a" onValueChange={onValueChange} />);
    act(() => {
      for (const name of clicks) tab(name).click();
    });
    expect(selectedTabs()).toEqual([selected]);
    expect(changes).toEqual(clicks);
  });
});

describe('Tabs, a parent that refuses a change', () => {
  it('reports the next click on the same tab again', () => {
    const { changes, onValueChange } = collect();
    render(<List tabs={['a', 'b']} value="a" onValueChange={onValueChange} />);
    for (let click = 0; click < 2; click += 1) {
      act(() => {
        tab('b').click();
      });
    }
    expect(selectedTabs()).toEqual(['a']);
    expect(changes).toEqual(['b', 'b']);
  });
});
