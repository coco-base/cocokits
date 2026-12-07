import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { CckFieldErrorImports } from '@cocokits/angular/field-error';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckHintImports } from '@cocokits/angular/hint';
import { CckLabelImports } from '@cocokits/angular/label';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { imports as groupImports, item, must } from './fixtures';

const imports = [
  ...groupImports,
  ...CckFormFieldImports,
  ...CckLabelImports,
  ...CckHintImports,
  ...CckFieldErrorImports,
];

const toggles = '<button cckToggle value="day">Day</button><button cckToggle value="week">Week</button>';

const field = (fieldAttributes = '', groupAttributes = ''): string =>
  `<cck-form-field id="f" ${fieldAttributes}>
    <label cckLabel>Range</label>
    <cck-toggle-group ${groupAttributes}>${toggles}</cck-toggle-group>
    <cck-hint>Shown in the chart.</cck-hint>
    <cck-field-error>Pick a range.</cck-field-error>
  </cck-form-field>`;

const group = (container: Element): HTMLElement => must(container.querySelector<HTMLElement>('cck-toggle-group'));

describe('Toggle group in a FormField', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('is named by the Label, described by the hint and reports group so the Label has no for', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { container } = await render(field(), { imports });
    const label = container.querySelector('label.cck-label');
    expect(label?.hasAttribute('for')).toBe(false);
    expect(group(container).getAttribute('aria-labelledby')).toBe(label?.id);
    expect(group(container).id).toBe('f-control');
    const hint = container.querySelector('cck-hint')?.id ?? '';
    expect(group(container).getAttribute('aria-describedby')).toBe(`${hint} f-error-1`);
    expect(screen.getByRole('radiogroup', { name: 'Range' })).toBe(group(container));
    expect(warn).not.toHaveBeenCalled();
  });

  it('keeps an aria-label of the author over the Label', async () => {
    const { container } = await render(field('', 'aria-label="Mine"'), { imports });
    expect(group(container).hasAttribute('aria-labelledby')).toBe(false);
    expect(group(container).getAttribute('aria-label')).toBe('Mine');
  });

  it('takes the disabled and required state of the field', async () => {
    const { container } = await render(field('disabled required'), { imports });
    expect(group(container).getAttribute('aria-disabled')).toBe('true');
    expect(group(container).hasAttribute('data-disabled')).toBe(true);
    expect(group(container).getAttribute('aria-required')).toBe('true');
    expect(item('Day').disabled).toBe(true);
    expect(item('Week').disabled).toBe(true);
  });

  it('shows the invalid state and the field error only after the group was left', async () => {
    const user = userEvent.setup();
    const { container } = await render(`${field('', 'required')}<button type="button">after</button>`, { imports });
    const error = (): string => container.querySelector('cck-field-error')?.textContent.trim() ?? '';
    expect(group(container).hasAttribute('data-invalid')).toBe(false);
    expect(error()).toBe('');
    item('Day').focus();
    await user.click(screen.getByText('after'));
    expect(group(container).getAttribute('aria-invalid')).toBe('true');
    expect(group(container).hasAttribute('data-invalid')).toBe(true);
    expect(error()).toBe('Pick a range.');
    await user.click(item('Day'));
    expect(group(container).hasAttribute('data-invalid')).toBe(false);
  });

  it('names a multiple group the same way and shows invalid through data-invalid only', async () => {
    const user = userEvent.setup();
    const { container } = await render(`${field('', 'multiple required')}<button type="button">after</button>`, {
      imports,
    });
    expect(screen.getByRole('group', { name: 'Range' })).toBe(group(container));
    item('Day').focus();
    await user.click(screen.getByText('after'));
    expect(group(container).hasAttribute('data-invalid')).toBe(true);
    expect(group(container).hasAttribute('aria-invalid')).toBe(false);
  });

  it('does not claim the field from a Toggle inside it', async () => {
    const { container } = await render(field(), { imports });
    expect(item('Day').id).toBe('');
    expect(group(container).id).toBe('f-control');
  });
});
