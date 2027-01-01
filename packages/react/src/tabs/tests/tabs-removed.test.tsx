// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { Tabs, type TabsChangeDetails } from '../index';
import { panelOf, selectedTabs } from './fixtures';

afterEach(cleanup);

interface ListProps {
  readonly tabs: readonly string[];
  readonly disabled?: readonly string[];
  readonly value?: string;
  readonly defaultValue?: string;
  readonly onValueChange?: (value: string, details: TabsChangeDetails) => void;
}

function List({ tabs, disabled = [], ...root }: ListProps): ReactElement {
  return (
    <StrictMode>
      <Tabs.Root {...root}>
        <Tabs.List aria-label="Tabs">
          {tabs.map((name) => (
            <Tabs.Trigger key={name} value={name} disabled={disabled.includes(name)}>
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

const shownPanels = (): string[] => screen.queryAllByRole('tabpanel').map((panel) => panel.textContent);

describe('Tabs, the selected tab is removed', () => {
  it.each([
    { name: 'the next tab', tabs: ['a', 'c'], disabled: [], selected: 'c' },
    { name: 'the next enabled tab', tabs: ['a', 'c', 'd'], disabled: ['c'], selected: 'd' },
    { name: 'the tab before, with none after', tabs: ['a'], disabled: [], selected: 'a' },
    { name: 'the tab before, with only disabled ones after', tabs: ['a', 'c'], disabled: ['c'], selected: 'a' },
    { name: 'the next tab, when one before goes too', tabs: ['c', 'd'], disabled: [], selected: 'c' },
    { name: 'the next tab, when one comes before', tabs: ['z', 'a', 'c'], disabled: [], selected: 'c' },
  ])('selects $name, shows its panel and reports it once', ({ tabs, disabled, selected }) => {
    const changes: unknown[] = [];
    const onValueChange = (value: string, { reason, event }: TabsChangeDetails): void => {
      changes.push([value, reason, event]);
    };
    const { rerender } = render(<List tabs={['a', 'b', 'c', 'd']} defaultValue="b" onValueChange={onValueChange} />);
    rerender(<List tabs={tabs} disabled={disabled} defaultValue="b" onValueChange={onValueChange} />);
    expect(selectedTabs()).toEqual([selected]);
    expect(panelOf(selected).hidden).toBe(false);
    expect(shownPanels()).toEqual([`${selected} panel`]);
    expect(changes).toEqual([[selected, 'removed', null]]);
  });

  it('reports it once when no value was given', () => {
    const changes: string[] = [];
    const onValueChange = (value: string): void => void changes.push(value);
    const { rerender } = render(<List tabs={['a', 'b', 'c']} onValueChange={onValueChange} />);
    expect(selectedTabs()).toEqual(['a']);
    rerender(<List tabs={['b', 'c']} onValueChange={onValueChange} />);
    expect(selectedTabs()).toEqual(['b']);
    expect(changes).toEqual(['b']);
  });

  it('moves nothing until the parent writes the new value, and asks once', () => {
    const changes: string[] = [];
    const onValueChange = (value: string): void => void changes.push(value);
    const { rerender } = render(<List tabs={['a', 'b', 'c']} value="b" onValueChange={onValueChange} />);
    rerender(<List tabs={['a', 'c']} value="b" onValueChange={onValueChange} />);
    rerender(<List tabs={['a', 'c']} value="b" onValueChange={onValueChange} />);
    expect(selectedTabs()).toEqual([]);
    expect(changes).toEqual(['c']);
    rerender(<List tabs={['a', 'c']} value="c" onValueChange={onValueChange} />);
    expect(selectedTabs()).toEqual(['c']);
    expect(changes).toEqual(['c']);
  });

  it('reports nothing when the app removes the tab and selects another one itself', async () => {
    const user = userEvent.setup();
    const changes: string[] = [];
    function App(): ReactElement {
      const [shown, setShown] = useState(true);
      const [value, setValue] = useState('b');
      const hide = (): void => {
        setShown(false);
        setValue('a');
      };
      return (
        <>
          <button onClick={hide}>hide</button>
          <List
            tabs={shown ? ['a', 'b', 'c'] : ['a', 'c']}
            value={value}
            onValueChange={(next) => changes.push(next)}
          />
        </>
      );
    }
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'hide' }));
    expect(selectedTabs()).toEqual(['a']);
    expect(changes).toEqual([]);
  });

  it('selects nothing and reports nothing with no enabled tab left, then the first enabled one', () => {
    const changes: string[] = [];
    const onValueChange = (value: string): void => void changes.push(value);
    const { rerender } = render(
      <List tabs={['a', 'b']} disabled={['a']} defaultValue="b" onValueChange={onValueChange} />,
    );
    rerender(<List tabs={['a']} disabled={['a']} defaultValue="b" onValueChange={onValueChange} />);
    expect(selectedTabs()).toEqual([]);
    expect(changes).toEqual([]);
    rerender(<List tabs={['a', 'c']} disabled={['a']} defaultValue="b" onValueChange={onValueChange} />);
    expect(selectedTabs()).toEqual(['c']);
    expect(changes).toEqual(['c']);
  });

  it('reports nothing when the last tab, another tab or the whole Tabs goes', () => {
    const changes: string[] = [];
    const onValueChange = (value: string): void => void changes.push(value);
    const { rerender, unmount } = render(
      <List tabs={['a', 'b', 'c']} defaultValue="b" onValueChange={onValueChange} />,
    );
    rerender(<List tabs={['b']} defaultValue="b" onValueChange={onValueChange} />);
    expect(selectedTabs()).toEqual(['b']);
    rerender(<List tabs={[]} defaultValue="b" onValueChange={onValueChange} />);
    unmount();
    expect(changes).toEqual([]);
  });

  it('keeps a start value that names no tab, without a report', () => {
    const changes: string[] = [];
    render(<List tabs={['a', 'b']} defaultValue="x" onValueChange={(value) => changes.push(value)} />);
    expect(selectedTabs()).toEqual([]);
    expect(changes).toEqual([]);
  });
});
