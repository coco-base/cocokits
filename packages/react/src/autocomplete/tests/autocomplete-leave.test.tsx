// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Example, gone, input, stubTopLayer } from './fixtures';

beforeEach(() => {
  stubTopLayer();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const log: string[] = [];

function Bound({ bound }: { readonly bound: boolean }) {
  const [value, setValue] = useState<string | null>('Cherry');
  const [text, setText] = useState('Cherry');
  const [open, setOpen] = useState(false);
  return (
    <Example
      {...(bound ? { value, inputValue: text, open } : { defaultValue: 'Cherry' })}
      onValueChange={(next) => {
        log.push(`value ${String(next)}`);
        setValue(next as string | null);
        input().blur();
      }}
      onInputValueChange={(next: string) => {
        log.push(`text ${next}`);
        setText(next);
      }}
      onOpenChange={(next: boolean) => {
        log.push(`open ${String(next)}`);
        setOpen(next);
      }}
    />
  );
}

it.each([true, false])(
  'bound %s: tells one text and one close when the value handler moves the focus',
  async (bound) => {
    const user = userEvent.setup();
    render(<Bound bound={bound} />);
    await user.click(input());
    await screen.findByRole('listbox');
    log.length = 0;
    await user.click(screen.getByRole('option', { name: 'Apple' }));
    await gone();
    expect(log).toEqual(['value Apple', 'text Apple', 'open false']);
    expect(input().value).toBe('Apple');
  },
);
