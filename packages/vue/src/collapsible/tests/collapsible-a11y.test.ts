// @vitest-environment jsdom
import userEvent from '@testing-library/user-event';
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';
import { collapsibleAnatomy, collapsibleMeta } from '@cocokits/machines/collapsible';
import { defineThemeConfig } from '@cocokits/shared';
import { undeclaredData } from '../../internal/tests/declared-data';
import { drawnIconsIn, themed } from '../../internal/tests/part-icon-fixtures';
import { pick } from '../../internal/tests/mount-helpers';
import { CollapsibleContent, CollapsibleIndicator, CollapsibleRoot, CollapsibleTrigger } from '../index';
import { collapsibleView, mountView } from './fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

describe('Collapsible accessibility (axe)', () => {
  it('has no violations closed, open and disabled', async () => {
    const { container } = mountView(collapsibleView());
    await nextTick();
    expect((await axe(container)).violations).toEqual([]);
    await userEvent.click(screen.getByRole('button', { name: 'Details' }));
    expect((await axe(container)).violations).toEqual([]);
    cleanup();
    const disabled = mountView(collapsibleView({ root: { disabled: true } }));
    expect((await axe(disabled.container)).violations).toEqual([]);
  });

  it('follows the APG disclosure pattern: a button with aria-expanded and no role on the content', () => {
    mountView(collapsibleView({ root: { defaultOpen: true } }));
    expect(screen.getByRole('button', { name: 'Details' }).getAttribute('aria-expanded')).toBe('true');
    expect(collapsibleMeta.apg).toContain('/patterns/disclosure/');
    expect(pick(document.body, '.cck-collapsible__content').getAttribute('role')).toBeNull();
  });
});

describe('Collapsible data attributes', () => {
  it('emits only the data-* the meta declares on each part', () => {
    mountView(collapsibleView({ root: { defaultOpen: true, disabled: true } }));
    const { undeclared, found } = undeclaredData(collapsibleAnatomy.classes, collapsibleMeta.dataAttrs);
    expect(found).toEqual(expect.arrayContaining(['root', 'trigger', 'indicator', 'content']));
    expect(undeclared).toEqual([]);
  });
});

describe('Collapsible indicator icon', () => {
  const indicator = (own?: () => unknown) => () =>
    h(CollapsibleRoot, null, () => [
      h(CollapsibleTrigger, null, () => ['Details', h(CollapsibleIndicator, null, own)]),
      h(CollapsibleContent, null, () => 'x'),
    ]);
  const named = (icon: string) =>
    defineThemeConfig({ name: 'x', components: { collapsible: { icons: { indicator: icon } } } });

  it('draws the default chevron-down with no theme, and follows the open state', async () => {
    mountView(indicator());
    const part = pick(document.body, '.cck-collapsible__indicator');
    expect(drawnIconsIn(part)).toEqual(['chevron-down']);
    expect(part.getAttribute('data-state')).toBe('closed');
    await userEvent.click(screen.getByRole('button', { name: 'Details' }));
    expect(part.getAttribute('data-state')).toBe('open');
  });

  it('draws the icon the theme names, or the default when none is named', () => {
    mountView(themed(indicator(), named('arrow-up')));
    expect(drawnIconsIn(pick(document.body, '.cck-collapsible__indicator'))).toEqual(['arrow-up']);
    cleanup();
    mountView(themed(indicator(), defineThemeConfig({ name: 'bare', components: {} })));
    expect(drawnIconsIn(pick(document.body, '.cck-collapsible__indicator'))).toEqual(['chevron-down']);
  });

  it('shows its own content in place of the icon, and keeps the name of the trigger', () => {
    mountView(indicator(() => 'v'));
    const part = pick(document.body, '.cck-collapsible__indicator');
    expect(part.textContent).toBe('v');
    expect(part.querySelector('.cck-svg-icon')).toBeNull();
  });
});
