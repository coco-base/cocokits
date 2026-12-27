// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DateField } from '../../date-field';
import { DatePicker, DateRangePicker } from '../../date-picker';
import { TimeField } from '../../time-field';
import { TimePicker } from '../../time-picker';

afterEach(cleanup);

const onClick = vi.fn();
it.each([
  ['Date field', <DateField.Root key="a" data-testid="root" aria-label="x" onClick={onClick} />],
  ['Time field', <TimeField.Root key="e" data-testid="root" aria-label="x" onClick={onClick} />],
  ['Time picker', <TimePicker.Root key="b" data-testid="root" aria-label="x" onClick={onClick} />],
  ['Date picker', <DatePicker.Root key="c" data-testid="root" aria-label="x" onClick={onClick} />],
  ['Date range picker', <DateRangePicker.Root key="d" data-testid="root" aria-label="x" onClick={onClick} />],
])('the root of the %s listens to the tap itself, and the onClick of the author still runs', (_name, ui) => {
  onClick.mockClear();
  const { rerender } = render(ui);
  fireEvent.click(screen.getByTestId('root'));
  expect(onClick).toHaveBeenCalledOnce();
  rerender(<div />);
  cleanup();
  render({ ...ui, props: { ...(ui.props as object), onClick: undefined } });
  expect(screen.getByTestId('root').onclick).not.toBeNull();
});
