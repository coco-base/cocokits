// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup } from '@testing-library/vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mountView } from '../../internal/tests/mount-helpers';
import { increment, input, numberField } from './fixtures';

afterEach(cleanup);

describe('NumberField blur event', () => {
  it('emits blur once with the event when the focus leaves the input, after the commit', async () => {
    const calls: string[] = [];
    const onBlur = vi.fn(() => calls.push('blur'));
    mountView(() => numberField({ 'onUpdate:modelValue': () => calls.push('update'), onBlur }));
    await userEvent.type(input(), '42');
    expect(onBlur).not.toHaveBeenCalled();
    await userEvent.tab();
    expect(calls).toEqual(['update', 'blur']);
    expect(onBlur).toHaveBeenCalledWith(expect.any(FocusEvent));
  });

  it('keeps the blur listener of the input part beside the one of the root', async () => {
    const onBlur = vi.fn();
    const onInputBlur = vi.fn();
    mountView(() => numberField({ onBlur }, { onBlur: onInputBlur }));
    await userEvent.click(input());
    await userEvent.tab();
    expect(onBlur).toHaveBeenCalledTimes(1);
    expect(onInputBlur).toHaveBeenCalledTimes(1);
  });

  it('emits no blur for a mouse press on a stepper, which leaves the focus in the input', async () => {
    const onBlur = vi.fn();
    mountView(() => numberField({ defaultValue: 1, onBlur }));
    await userEvent.click(input());
    await userEvent.click(increment() as HTMLElement);
    expect(document.activeElement).toBe(input());
    expect(input().value).toBe('2');
    expect(onBlur).not.toHaveBeenCalled();
  });

  it('emits blur once when code moves the focus to a stepper, and nothing when the stepper loses it', () => {
    const onBlur = vi.fn();
    mountView(() => numberField({ onBlur }));
    input().focus();
    increment()?.focus();
    expect(document.activeElement).toBe(increment());
    expect(onBlur).toHaveBeenCalledTimes(1);
    increment()?.blur();
    expect(onBlur).toHaveBeenCalledTimes(1);
  });
});
