// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/vue';
import { h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { Radio, RadioGroup } from '../src/index';

afterEach(cleanup);

const stopSubmit = (event: Event): void => {
  event.preventDefault();
};

const group = (): HTMLElement => screen.getByRole('radiogroup');

describe('themed RadioGroup submitted', () => {
  it('declares submitted like touched, with the default undefined, so an absent prop is not false', () => {
    const props = (
      RadioGroup as unknown as { props: Record<'submitted' | 'touched', { default?: unknown } | undefined> }
    ).props;
    expect(Object.keys(props)).toContain('submitted');
    expect(props.submitted?.default).toBe(props.touched?.default);
    expect(props.submitted?.default).toBeUndefined();
  });

  it.each([
    { submitted: true, invalid: true },
    { submitted: false, invalid: false },
  ])('passes submitted $submitted to the base: invalid is $invalid', ({ submitted, invalid }) => {
    render(() => h(RadioGroup, { ariaLabel: 'Plan', required: true, submitted }, () => [h(Radio, { value: 'a' })]));
    expect(group().hasAttribute('aria-invalid')).toBe(invalid);
  });

  it('hides the error when the owner passes submitted back to false after a submit', async () => {
    const submitted = ref<boolean | undefined>(undefined);
    render(() =>
      h('form', { novalidate: true, onSubmit: stopSubmit }, [
        h(RadioGroup, { ariaLabel: 'Plan', required: true, submitted: submitted.value }, () => [
          h(Radio, { value: 'a' }),
        ]),
      ]),
    );
    await nextTick();
    document.querySelector('form')?.requestSubmit();
    await nextTick();
    expect(group().getAttribute('aria-invalid')).toBe('true');
    submitted.value = false;
    await nextTick();
    expect(group().hasAttribute('aria-invalid')).toBe(false);
  });
});
