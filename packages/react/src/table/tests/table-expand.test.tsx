// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Table } from '../index';
import { Example, must } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const triggers = (): HTMLElement[] => screen.getAllByRole('button', { name: 'Toggle details' });
const detail = (value: string): HTMLElement => {
  const trigger = triggers()[value === 'a' ? 0 : 1];
  return must(document.getElementById(trigger.getAttribute('aria-controls') ?? ''));
};

describe('Table expansion', () => {
  it('toggles aria-expanded, data-expanded and hidden together, and keeps the detail content rendered', async () => {
    render(<Example />);
    const [first] = triggers();
    const row = document.querySelector('.cck-table__row');
    expect(first.getAttribute('aria-expanded')).toBe('false');
    expect(detail('a').hasAttribute('hidden')).toBe(true);
    expect(detail('a').textContent).toBe('Detail of Ada');
    await userEvent.click(first);
    expect(first.getAttribute('aria-expanded')).toBe('true');
    expect(first.hasAttribute('data-expanded')).toBe(true);
    expect(row?.hasAttribute('data-expanded')).toBe(true);
    expect(detail('a').hasAttribute('hidden')).toBe(false);
    expect(detail('b').hasAttribute('hidden')).toBe(true);
    await userEvent.click(first);
    expect(first.getAttribute('aria-expanded')).toBe('false');
    expect(row?.hasAttribute('data-expanded')).toBe(false);
    expect(detail('a').hasAttribute('hidden')).toBe(true);
  });

  it('points aria-controls at the detail row id built from the root id and the value', () => {
    render(<Example />);
    const [first] = triggers();
    expect(first.getAttribute('aria-controls')).toMatch(/-detail-a$/);
    expect(detail('a')).not.toBeNull();
    expect(detail('a').className).toBe('cck-table__detail-row');
  });

  it('reports the new list with the reason user and not for a change the parent makes', async () => {
    const onExpandedChange = vi.fn();
    function Parent(): React.ReactElement {
      const [keys, setKeys] = useState<readonly string[]>([]);
      return (
        <>
          <button
            onClick={() => {
              setKeys(['a', 'b']);
            }}
          >
            all
          </button>
          <Example expandedKeys={keys} onExpandedChange={onExpandedChange} />
        </>
      );
    }
    render(<Parent />);
    await userEvent.click(screen.getByRole('button', { name: 'all' }));
    expect(onExpandedChange).not.toHaveBeenCalled();
    expect(detail('b').hasAttribute('hidden')).toBe(false);
    await userEvent.click(triggers()[0]);
    expect(onExpandedChange).toHaveBeenCalledTimes(1);
    const [keys, details] = onExpandedChange.mock.calls[0] as [string[], { reason: string }];
    expect(keys).toEqual(['b']);
    expect(details.reason).toBe('user');
  });

  it('starts from defaultExpandedKeys', () => {
    render(<Example defaultExpandedKeys={['b']} />);
    expect(detail('b').hasAttribute('hidden')).toBe(false);
    expect(triggers()[1]?.getAttribute('aria-expanded')).toBe('true');
  });

  it('disables the expand trigger of a disabled row, also from rowConfig, and an own false wins over rowConfig', async () => {
    const onExpandedChange = vi.fn();
    const { rerender } = render(<Example onExpandedChange={onExpandedChange} secondRow={{ disabled: true }} />);
    expect((triggers()[1] as HTMLButtonElement).disabled).toBe(true);
    expect(triggers()[1]?.hasAttribute('data-disabled')).toBe(true);
    await userEvent.click(triggers()[1]);
    expect(onExpandedChange).not.toHaveBeenCalled();
    const config = (): { disabled: boolean } => ({ disabled: true });
    rerender(<Example rowConfig={config} secondRow={{ disabled: false }} />);
    expect((triggers()[0] as HTMLButtonElement).disabled).toBe(true);
    expect((triggers()[1] as HTMLButtonElement).disabled).toBe(false);
  });

  it('names the trigger by labels, then by the instance labels, then by aria-label, and not at all with aria-labelledby', () => {
    const { rerender } = render(<Example />);
    expect(triggers()).toHaveLength(2);
    rerender(<Example labels={{ expandTrigger: 'Show' }} />);
    expect(screen.getAllByRole('button', { name: 'Show' })).toHaveLength(2);
    rerender(
      <Table.Root aria-label="t" labels={{ expandTrigger: 'Show' }}>
        <Table.Body>
          <Table.Row value="a">
            <Table.Cell>
              <Table.ExpandTrigger aria-label="Mine" />
              <Table.ExpandTrigger aria-labelledby="x" />
            </Table.Cell>
          </Table.Row>
        </Table.Body>
      </Table.Root>,
    );
    const [own, labelled] = [...document.querySelectorAll('.cck-table__expand-trigger')];
    expect(own.getAttribute('aria-label')).toBe('Mine');
    expect(labelled.hasAttribute('aria-label')).toBe(false);
    expect(labelled.getAttribute('aria-labelledby')).toBe('x');
  });

  it('lets Enter and Space on an expand trigger toggle its detail row', async () => {
    render(<Example />);
    triggers()[0]?.focus();
    await userEvent.keyboard('{Enter}');
    expect(detail('a').hasAttribute('hidden')).toBe(false);
    await userEvent.keyboard(' ');
    expect(detail('a').hasAttribute('hidden')).toBe(true);
  });
});
