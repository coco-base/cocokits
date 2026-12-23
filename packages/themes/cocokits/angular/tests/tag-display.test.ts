import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { screen } from '@testing-library/angular';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';

/**
 * The cocokits theme owns the look, so each part that is a tag lays out like the element it used to be: the tag
 * and the same part class on its default element get the same computed `display`.
 */
const PARTS = [
  { tag: 'cck-accordion', cls: 'cck-accordion', element: 'div' },
  { tag: 'cck-accordion-item', cls: 'cck-accordion__item', element: 'div', parent: 'cck-accordion' },
  { tag: 'cck-alert', cls: 'cck-alert', element: 'div' },
  { tag: 'cck-alert-actions', cls: 'cck-alert__actions', element: 'div' },
  { tag: 'cck-alert-content', cls: 'cck-alert__content', element: 'div' },
  { tag: 'cck-alert-description', cls: 'cck-alert__description', element: 'div' },
  { tag: 'cck-alert-icon', cls: 'cck-alert__icon', element: 'span' },
  { tag: 'cck-badge', cls: 'cck-badge', element: 'span' },
  { tag: 'cck-badge-container', cls: 'cck-badge-container', element: 'div' },
  { tag: 'cck-checkbox', cls: 'cck-checkbox', element: 'div' },
  { tag: 'cck-collapsible', cls: 'cck-collapsible', element: 'div' },
  { tag: 'cck-dialog-description', cls: 'cck-dialog__description', element: 'p' },
  { tag: 'cck-field-error', cls: 'cck-field-error', element: 'div' },
  { tag: 'cck-form-field', cls: 'cck-form-field', element: 'div' },
  { tag: 'cck-hint', cls: 'cck-hint', element: 'div' },
  { tag: 'cck-menu-content', cls: 'cck-menu__content', element: 'div' },
  { tag: 'cck-menu-item', cls: 'cck-menu__item', element: 'div', parent: 'cck-menu__content' },
  { tag: 'cck-popover-arrow', cls: 'cck-popover__arrow', element: 'span' },
  { tag: 'cck-popover-content', cls: 'cck-popover__content', element: 'div' },
  { tag: 'cck-popover-description', cls: 'cck-popover__description', element: 'p' },
  { tag: 'cck-radio', cls: 'cck-radio', element: 'div' },
  { tag: 'cck-radio-group', cls: 'cck-radio-group', element: 'div' },
  { tag: 'cck-select', cls: 'cck-select', element: 'div' },
  { tag: 'cck-toggle-group', cls: 'cck-toggle-group', element: 'div' },
  { tag: 'cck-select-option', cls: 'cck-select__option', element: 'div' },
  { tag: 'cck-select-option-group', cls: 'cck-select__option-group', element: 'div' },
  { tag: 'cck-select-separator', cls: 'cck-select__separator', element: 'div' },
  { tag: 'cck-switch', cls: 'cck-switch', element: 'div' },
  { tag: 'cck-skeleton', cls: 'cck-skeleton', element: 'span' },
  { tag: 'cck-table-container', cls: 'cck-table__container', element: 'div' },
  { tag: 'cck-tag', cls: 'cck-tag', element: 'span' },
  { tag: 'cck-tab-nav-panel', cls: 'cck-tab-nav__panel', element: 'div' },
  { tag: 'cck-tabs', cls: 'cck-tabs', element: 'div' },
  { tag: 'cck-tab', cls: 'cck-tabs__panel', element: 'div' },
  { tag: 'cck-tooltip-arrow', cls: 'cck-tooltip__arrow', element: 'span' },
  { tag: 'cck-tooltip-content', cls: 'cck-tooltip__content', element: 'div' },
  { tag: 'cck-checkbox-group', cls: 'cck-checkbox-group', element: 'div' },
  { tag: 'cck-dialog-header', cls: 'cck-dialog__header', element: 'div' },
  { tag: 'cck-dialog-body', cls: 'cck-dialog__body', element: 'div' },
  { tag: 'cck-dialog-footer', cls: 'cck-dialog__footer', element: 'div' },
  { tag: 'cck-menu-checkbox-item', cls: 'cck-menu__checkbox-item', element: 'div', parent: 'cck-menu__content' },
  { tag: 'cck-menu-radio-group', cls: 'cck-menu__radio-group', element: 'div', parent: 'cck-menu__content' },
  { tag: 'cck-menu-radio-item', cls: 'cck-menu__radio-item', element: 'div', parent: 'cck-menu__content' },
  { tag: 'cck-menu-item-indicator', cls: 'cck-menu__item-indicator', element: 'span', parent: 'cck-menu__content' },
  { tag: 'cck-menu-group', cls: 'cck-menu__group', element: 'div', parent: 'cck-menu__content' },
  { tag: 'cck-menu-group-label', cls: 'cck-menu__group-label', element: 'div', parent: 'cck-menu__content' },
  { tag: 'cck-menu-item-leading', cls: 'cck-menu__item-leading', element: 'span', parent: 'cck-menu__content' },
  { tag: 'cck-menu-item-trailing', cls: 'cck-menu__item-trailing', element: 'span', parent: 'cck-menu__content' },
  {
    tag: 'cck-menu-item-supporting-text',
    cls: 'cck-menu__item-supporting-text',
    element: 'span',
    parent: 'cck-menu__content',
  },
  { tag: 'cck-menu-item-shortcut', cls: 'cck-menu__item-shortcut', element: 'span', parent: 'cck-menu__content' },
  { tag: 'cck-menu-sub-trigger', cls: 'cck-menu__sub-trigger', element: 'div', parent: 'cck-menu__content' },
  { tag: 'cck-menu-sub-content', cls: 'cck-menu__sub-content', element: 'div' },
  { tag: 'cck-select-header', cls: 'cck-select__header', element: 'div' },
  { tag: 'cck-select-empty', cls: 'cck-select__empty', element: 'div' },
  { tag: 'cck-select-footer', cls: 'cck-select__footer', element: 'div' },
  { tag: 'cck-select-option-description', cls: 'cck-select__option-description', element: 'span' },
  { tag: 'cck-select-option-leading', cls: 'cck-select__option-leading', element: 'span' },
  { tag: 'cck-toast', cls: 'cck-toast', element: 'div' },
  { tag: 'cck-toast-viewport', cls: 'cck-toast__viewport', element: 'div' },
  { tag: 'cck-toast-icon', cls: 'cck-toast__icon', element: 'span' },
  { tag: 'cck-toast-title', cls: 'cck-toast__title', element: 'div' },
  { tag: 'cck-toast-description', cls: 'cck-toast__description', element: 'div' },
  { tag: 'cck-tree', cls: 'cck-tree', element: 'div' },
  { tag: 'cck-tree-item', cls: 'cck-tree__item', element: 'div', parent: 'cck-tree' },
  { tag: 'cck-tree-item-indicator', cls: 'cck-tree__item-indicator', element: 'span', parent: 'cck-tree__item' },
  { tag: 'cck-tree-item-checkbox', cls: 'cck-tree__item-checkbox', element: 'span', parent: 'cck-tree__item' },
  { tag: 'cck-tooltip-title', cls: 'cck-tooltip__title', element: 'div' },
  { tag: 'cck-tooltip-description', cls: 'cck-tooltip__description', element: 'div' },
  { tag: 'cck-progress', cls: 'cck-progress', element: 'span' },
  { tag: 'cck-progress-label', cls: 'cck-progress__label', element: 'span' },
  { tag: 'cck-progress-value', cls: 'cck-progress__value', element: 'span' },
  { tag: 'cck-breadcrumb-page', cls: 'cck-breadcrumb__page', element: 'span' },
  { tag: 'cck-breadcrumb-ellipsis', cls: 'cck-breadcrumb__ellipsis', element: 'span' },
] as const;

const displayOf = (name: string, cls: string, parent?: string, hidden = false): string => {
  const el = document.createElement(name);
  el.className = cls;
  el.hidden = hidden;
  const box = document.createElement('div');
  if (parent) box.className = parent;
  box.append(el);
  document.body.append(box);
  return getComputedStyle(el).display;
};

describe('display of the tag parts', () => {
  beforeAll(() => {
    const css = readFileSync(join(import.meta.dirname, '../../core/dist/styles.css'), 'utf8');
    const style = document.createElement('style');
    // jsdom does not read cascade layers; the rules are the same without the wrapper.
    style.textContent = css.replace(/@layer\s+cocokits\s*\{/g, '@media all {');
    document.head.append(style);
  });
  afterEach(() => {
    document.body.replaceChildren();
  });

  it.each(PARTS)('$tag lays out like its $element', (part) => {
    const { tag, cls, element } = part;
    const parent = 'parent' in part ? part.parent : undefined;
    expect(displayOf(tag, cls, parent)).toBe(displayOf(element, cls, parent));
  });

  it.each(PARTS)('$tag stays hidden with the hidden attribute', (part) => {
    const parent = 'parent' in part ? part.parent : undefined;
    expect(displayOf(part.tag, part.cls, parent, true)).toBe('none');
  });

  it('keeps a space between a hint and an error in the description of the control', () => {
    document.body.innerHTML =
      '<cck-form-field class="cck-form-field"><input aria-label="Message" aria-describedby="f-hint-1 f-error-1" />' +
      '<div id="feedback" class="cck-form-field__feedback-wrapper">' +
      '<cck-hint id="f-hint-1" class="cck-hint">Help</cck-hint>' +
      '<cck-field-error id="f-error-1" class="cck-field-error">Enter a message.</cck-field-error>' +
      '</div></cck-form-field>';
    expect(screen.getByRole('textbox', { description: 'Help Enter a message.' })).toBeTruthy();
  });
});
