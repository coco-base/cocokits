import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckFormFieldImports } from '@cocokits/angular/form-field';
import { CckLabelImports } from '@cocokits/angular/label';
import { CckDatePickerImports } from '../index';
import { content, frames, must, root, stubOverlayApis, trigger } from './fixtures';

const imports = [...CckDatePickerImports, ...CckFormFieldImports, ...CckLabelImports];

beforeEach(() => {
  stubOverlayApis();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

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

/** jsdom has no layout: the picker root is at 10 px and the box of a form field at 40 px. */
function stubLefts(): void {
  vi.spyOn(root(), 'getBoundingClientRect').mockReturnValue(rect(10));
  const box = document.querySelector('.cck-form-field__input-wrapper');
  if (box) vi.spyOn(box, 'getBoundingClientRect').mockReturnValue(rect(40));
}

async function openPopup(): Promise<HTMLElement> {
  stubLefts();
  await userEvent.setup().click(trigger());
  await frames();
  return must(content());
}

describe('DatePicker placement', () => {
  it('lines up the start edge of a standalone popup with the root', async () => {
    await render(`<cck-date-picker aria-label="Visit" locale="en-US" />`, { imports });
    const popup = await openPopup();
    expect(popup.getAttribute('data-align')).toBe('start');
    expect(popup.style.left).toBe('10px');
  });

  it('lines up the start edge of the popup with the box of a form field', async () => {
    await render(`<cck-form-field><label cckLabel>Visit</label><cck-date-picker locale="en-US" /></cck-form-field>`, {
      imports,
    });
    const popup = await openPopup();
    expect(popup.getAttribute('data-align')).toBe('start');
    expect(popup.style.left).toBe('40px');
  });

  it('takes the align of the tag', async () => {
    await render(`<cck-date-picker aria-label="Visit" locale="en-US" align="end" />`, { imports });
    expect((await openPopup()).getAttribute('data-align')).toBe('end');
  });
});
