// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FieldError } from '../../field-error';
import { FormField } from '../../form-field';
import { Hint } from '../../hint';
import { Label } from '../../label';
import { content, mountView, must, picker, root, segment, settle, stubTopLayer, trigger } from './fixtures';
import { DatePickerContent, DatePickerField, DatePickerRoot, DatePickerTrigger } from '../index';

beforeEach(stubTopLayer);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

const inField = () =>
  h(
    FormField,
    { id: 'f' },
    {
      label: () => h(Label, null, () => 'Visit'),
      hint: () => h(Hint, null, () => 'Weekdays only.'),
      default: () => h(DatePickerRoot, { locale: 'en-US', defaultValue: '2026-12-05' }),
    },
  );

describe('DatePicker in a FormField', () => {
  it('is named by the Label, which renders no for, and the hint describes it', async () => {
    mountView(inField);
    await settle();
    const element = root();
    expect(element.getAttribute('aria-labelledby')).toBe('f-label');
    expect(element.id).toBe('f-control');
    expect(document.querySelector('label[for]')).toBeNull();
    const hint = screen.getByText('Weekdays only.');
    expect(element.getAttribute('aria-describedby')).toContain(hint.id);
    expect(segment('month').getAttribute('aria-describedby')).toContain(hint.id);
  });

  it('names each segment by its unit and the Label of the field', async () => {
    mountView(inField);
    await settle();
    const month = segment('month');
    expect(month.getAttribute('aria-labelledby')).toBe(`${month.id} f-label`);
    expect(screen.getByRole('spinbutton', { name: 'month Visit' })).toBe(month);
  });

  it('focuses the first segment on a press on the box outside a segment', async () => {
    const user = userEvent.setup();
    mountView(inField);
    await settle();
    await user.click(root());
    expect(document.activeElement).toBe(segment('month'));
  });

  it('shows the focus of a read-only segment after a press on the box', async () => {
    const user = userEvent.setup();
    mountView(() =>
      h(FormField, { readonly: true }, () => h(DatePickerRoot, { 'aria-label': 'Visit', locale: 'en-US' })),
    );
    await settle();
    const focus = vi.spyOn(segment('month'), 'focus');
    await user.click(must(document.querySelector<HTMLElement>('.cck-form-field__input-wrapper')));
    expect(document.activeElement).toBe(segment('month'));
    expect(focus.mock.calls).toEqual([[{ focusVisible: true }]]);
  });

  it('registers one control: no warning about a second control', async () => {
    const warn = vi.spyOn(console, 'warn');
    mountView(inField);
    await settle();
    expect(warn.mock.calls.filter((call) => String(call[0]).includes('FormField holds one control'))).toEqual([]);
  });

  it('lines up the popup with the box of the field', async () => {
    const user = userEvent.setup();
    mountView(inField);
    await settle();
    const wrapper = must(document.querySelector<HTMLElement>('.cck-form-field__input-wrapper'));
    const rect = (left: number): DOMRect => ({
      left,
      right: left + 100,
      top: 0,
      bottom: 30,
      width: 100,
      height: 30,
      x: left,
      y: 0,
      toJSON: () => ({}),
    });
    const wrapperRect = vi.spyOn(wrapper, 'getBoundingClientRect').mockReturnValue(rect(40));
    vi.spyOn(root(), 'getBoundingClientRect').mockReturnValue(rect(10));
    await user.click(trigger());
    await settle();
    expect(content()).not.toBeNull();
    // The anchor is the box: the position of the popup reads the wrapper.
    expect(wrapperRect).toHaveBeenCalled();
  });

  it('opens the popup at the start edge of the field box', async () => {
    const user = userEvent.setup();
    mountView(inField);
    await settle();
    await user.click(trigger());
    await settle();
    expect(content()?.getAttribute('data-align')).toBe('start');
  });

  it('opens a standalone popup at the start edge', async () => {
    const user = userEvent.setup();
    mountView(() => picker());
    await settle();
    await user.click(trigger());
    await settle();
    expect(content()?.getAttribute('data-align')).toBe('start');
  });

  it('opens a standalone popup with its left edge on the left edge of the root', async () => {
    const user = userEvent.setup();
    const box = (left: number, width: number): DOMRect => new DOMRect(left, 100, width, 30);
    // jsdom has no layout: give the viewport a size, the root a box and the popup its own width.
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1000);
    vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(800);
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(300);
    mountView(() => picker());
    await settle();
    vi.spyOn(root(), 'getBoundingClientRect').mockReturnValue(box(120, 200));
    await user.click(trigger());
    await settle();
    expect(content()?.style.left).toBe('120px');
  });

  it('lets an align on the popup win', async () => {
    const user = userEvent.setup();
    mountView(() =>
      picker({}, () => [h(DatePickerField), h(DatePickerTrigger), h(DatePickerContent, { align: 'end' })]),
    );
    await settle();
    await user.click(trigger());
    await settle();
    expect(content()?.getAttribute('data-align')).toBe('end');
  });

  it('shows invalid after the user left it, and the error of the field', async () => {
    mountView(() =>
      h(
        FormField,
        { id: 'g' },
        {
          label: () => h(Label, null, () => 'Visit'),
          error: () => h(FieldError, null, () => 'Pick a weekday.'),
          default: () =>
            h(DatePickerRoot, { locale: 'en-US', min: '2026-12-10', defaultValue: '2026-12-05', touched: true }),
        },
      ),
    );
    await settle();
    expect(root().hasAttribute('data-invalid')).toBe(true);
    expect(screen.getByText('Pick a weekday.')).toBeTruthy();
  });
});
