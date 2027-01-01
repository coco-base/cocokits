// @vitest-environment jsdom
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { StrictMode, useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Slider } from '../index';
import type { SliderValue } from '../slider.types';
import { boxTrack, inputs, move, One, Pair, release, root, press } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const values = (): string[] => inputs().map((input) => input.value);

describe('Slider pointer', () => {
  it('a press at 75 percent sets 75, a drag to 25 ends there: changes, then one commit', () => {
    const onValueChange = vi.fn();
    const onValueCommit = vi.fn();
    render(
      <StrictMode>
        <One defaultValue={10} onValueChange={onValueChange} onValueCommit={onValueCommit} />
      </StrictMode>,
    );
    const track = boxTrack(200);
    press(track, { clientX: 150 });
    expect(values()).toEqual(['75']);
    expect(root().hasAttribute('data-dragging')).toBe(true);
    expect(document.querySelector('.cck-slider__thumb')?.hasAttribute('data-dragging')).toBe(true);
    move(track, { clientX: 100 });
    move(track, { clientX: 70 });
    move(track, { clientX: 50 });
    expect(onValueCommit).not.toHaveBeenCalled();
    release(track, { clientX: 50 });
    expect(values()).toEqual(['25']);
    expect(onValueChange.mock.calls.map((call: unknown[]) => call[0])).toEqual([75, 50, 35, 25]);
    expect(onValueChange.mock.calls[0]?.[1]).toMatchObject({ reason: 'user' });
    expect(onValueCommit).toHaveBeenCalledTimes(1);
    expect(onValueCommit).toHaveBeenCalledWith(25);
    expect(root().hasAttribute('data-dragging')).toBe(false);
  });

  it('focuses the moved thumb, and a press without a change gives no commit', () => {
    const onValueCommit = vi.fn();
    render(<One defaultValue={50} onValueCommit={onValueCommit} />);
    const track = boxTrack(200);
    press(track, { clientX: 100 });
    release(track, { clientX: 100 });
    expect(document.activeElement).toBe(inputs()[0]);
    expect(onValueCommit).not.toHaveBeenCalled();
  });

  it('moves the nearer thumb of a range and keeps the thumbs from crossing', () => {
    const onValueCommit = vi.fn();
    render(<Pair onValueCommit={onValueCommit} />);
    const track = boxTrack(200);
    press(track, { clientX: 180 });
    expect(values()).toEqual(['20', '90']);
    move(track, { clientX: 20 });
    expect(values()).toEqual(['20', '20']);
    release(track, { clientX: 20 });
    expect(onValueCommit).toHaveBeenCalledWith([20, 20]);
    expect(document.activeElement).toBe(inputs()[1]);
  });

  it('follows the vertical axis: the bottom is min', () => {
    render(<One orientation="vertical" defaultValue={0} />);
    const track = boxTrack(200, true);
    press(track, { clientY: 50 });
    expect(values()).toEqual(['75']);
    release(track, { clientY: 50 });
  });

  it('ignores a secondary button, a second pointer, and the native input as target', () => {
    const onValueChange = vi.fn();
    render(<Pair onValueChange={onValueChange} />);
    const track = boxTrack(200);
    fireEvent.pointerDown(track, { clientX: 100, pointerId: 1, button: 2 });
    expect(onValueChange).not.toHaveBeenCalled();
    press(track, { clientX: 190 }, 1);
    press(track, { clientX: 10 }, 2);
    move(track, { clientX: 10 }, 2);
    expect(values()).toEqual(['20', '95']);
    release(track, { clientX: 95 }, 1);
    onValueChange.mockClear();
    fireEvent.pointerDown(inputs()[0], { clientX: 100, pointerId: 3, button: 0 });
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('does nothing while disabled, and only focuses while read-only', () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<One defaultValue={10} disabled onValueChange={onValueChange} />);
    const track = boxTrack(200);
    press(track, { clientX: 150 });
    expect(values()).toEqual(['10']);
    expect(document.activeElement).not.toBe(inputs()[0]);
    rerender(<One defaultValue={10} readOnly onValueChange={onValueChange} />);
    press(boxTrack(200), { clientX: 150 });
    expect(values()).toEqual(['10']);
    expect(document.activeElement).toBe(inputs()[0]);
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('Slider keys', () => {
  it.each([
    ['{ArrowRight}', 51],
    ['{ArrowUp}', 51],
    ['{ArrowLeft}', 49],
    ['{ArrowDown}', 49],
    ['{PageUp}', 60],
    ['{PageDown}', 40],
    ['{Shift>}{ArrowRight}{/Shift}', 60],
    ['{Home}', 0],
    ['{End}', 100],
  ])('%s moves 50 to %i, with one change and one commit', async (keys, expected) => {
    const onValueChange = vi.fn();
    const onValueCommit = vi.fn();
    render(<One defaultValue={50} onValueChange={onValueChange} onValueCommit={onValueCommit} />);
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard(keys);
    expect(values()).toEqual([String(expected)]);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueChange).toHaveBeenCalledWith(expected, expect.objectContaining({ reason: 'user' }));
    expect(onValueCommit).toHaveBeenCalledTimes(1);
    expect(onValueCommit).toHaveBeenCalledWith(expected);
  });

  it('uses largeStep, stops at the limits and gives nothing at the end', async () => {
    const onValueCommit = vi.fn();
    render(<One defaultValue={95} largeStep={25} onValueCommit={onValueCommit} />);
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{PageUp}');
    expect(values()).toEqual(['100']);
    onValueCommit.mockClear();
    await user.keyboard('{PageUp}');
    expect(onValueCommit).not.toHaveBeenCalled();
  });

  it('Home and End of a range stop at the neighbour; Tab goes start then end', async () => {
    render(<Pair minStepsBetweenThumbs={5} />);
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).toBe(inputs()[0]);
    await user.keyboard('{End}');
    expect(values()).toEqual(['75', '80']);
    await user.tab();
    expect(document.activeElement).toBe(inputs()[1]);
    await user.keyboard('{Home}');
    expect(values()).toEqual(['75', '80']);
    await user.keyboard('{ArrowRight}');
    expect(values()).toEqual(['75', '81']);
  });

  it('changes nothing while read-only', async () => {
    const onValueChange = vi.fn();
    render(<One defaultValue={50} readOnly onValueChange={onValueChange} />);
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{ArrowRight}{End}');
    expect(values()).toEqual(['50']);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('respects a key that the author prevented', async () => {
    const onValueChange = vi.fn();
    render(
      <Slider.Root aria-label="Volume" defaultValue={50} onValueChange={onValueChange}>
        <Slider.Track>
          <Slider.Thumb
            onKeyDown={(event) => {
              event.preventDefault();
            }}
          />
        </Slider.Track>
      </Slider.Root>,
    );
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(onValueChange).not.toHaveBeenCalled();
  });
});

describe('Slider native input', () => {
  it('three input events are three changes and the change event is one commit', () => {
    const onValueChange = vi.fn();
    const onValueCommit = vi.fn();
    render(<One defaultValue={10} onValueChange={onValueChange} onValueCommit={onValueCommit} />);
    const input = inputs()[0];
    for (const next of ['20', '30', '40']) fireEvent.input(input, { target: { value: next } });
    expect(
      onValueChange.mock.calls.map((call: unknown[]) => [call[0], (call[1] as { reason: string }).reason]),
    ).toEqual([
      [20, 'user'],
      [30, 'user'],
      [40, 'user'],
    ]);
    expect(onValueCommit).not.toHaveBeenCalled();
    act(() => {
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(onValueCommit).toHaveBeenCalledTimes(1);
    expect(onValueCommit).toHaveBeenCalledWith(40);
  });

  it('read-only: no change, no commit, and the input shows the state value again', () => {
    const onValueChange = vi.fn();
    const onValueCommit = vi.fn();
    render(<One defaultValue={10} readOnly onValueChange={onValueChange} onValueCommit={onValueCommit} />);
    const input = inputs()[0];
    fireEvent.input(input, { target: { value: '60' } });
    act(() => {
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(input.value).toBe('10');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(onValueCommit).not.toHaveBeenCalled();
  });

  it('the browser clamps a native value to the limits of the input, so a thumb stops at its neighbour', () => {
    const onValueChange = vi.fn();
    render(<Pair onValueChange={onValueChange} />);
    const start = inputs()[0];
    fireEvent.input(start, { target: { value: '95' } });
    expect(values()).toEqual(['80', '80']);
    expect(onValueChange).toHaveBeenCalledWith([80, 80], expect.objectContaining({ reason: 'user' }));
  });
});

describe('Slider controlled and uncontrolled', () => {
  it('a write from outside emits nothing, and the next user change shows and emits the normalised value', async () => {
    const onValueChange = vi.fn();
    const { rerender } = render(<One value={20} onValueChange={onValueChange} />);
    rerender(<One value={30} onValueChange={onValueChange} />);
    expect(values()).toEqual(['30']);
    expect(onValueChange).not.toHaveBeenCalled();
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(onValueChange).toHaveBeenCalledWith(31, expect.anything());
    expect(values()).toEqual(['31']);
  });

  it('follows a parent that sets the value from the callback', async () => {
    function Parent(): ReactElement {
      const [value, setValue] = useState<SliderValue>([20, 80]);
      return <Pair value={value} onValueChange={setValue} />;
    }
    render(<Parent />);
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(values()).toEqual(['22', '80']);
  });
});
