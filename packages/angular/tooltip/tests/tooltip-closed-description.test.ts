import { Component } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CckTooltipImports } from '../index';
import { stubOverlayApis } from './overlay-stubs';

@Component({
  imports: [...CckTooltipImports],
  template: `
    <button type="button" [cckTooltipTriggerFor]="text">Text</button>
    <button type="button" [cckTooltipTriggerFor]="parts">Parts</button>
    <button type="button" [cckTooltipTriggerFor]="partsAndText">Beside</button>
    <button type="button" [cckTooltipTriggerFor]="arrow">Arrow</button>
    <button type="button" [cckTooltipTriggerFor]="bold">Bold</button>
    <button type="button" [cckTooltipTriggerFor]="empty">Empty</button>
    <ng-template #text><cck-tooltip-content> Copy the link </cck-tooltip-content></ng-template>
    <ng-template #parts>
      <cck-tooltip-content>
        <cck-tooltip-title>{{ title }}</cck-tooltip-title>
        <cck-tooltip-description>Saved as you type.</cck-tooltip-description>
      </cck-tooltip-content>
    </ng-template>
    <ng-template #partsAndText>
      <cck-tooltip-content>
        Ignored
        <cck-tooltip-title>Autosave</cck-tooltip-title>
      </cck-tooltip-content>
    </ng-template>
    <ng-template #arrow>
      <cck-tooltip-content><cck-tooltip-arrow></cck-tooltip-arrow>Copy link</cck-tooltip-content>
    </ng-template>
    <ng-template #bold
      ><cck-tooltip-content><b>Copy</b> the link</cck-tooltip-content></ng-template
    >
    <ng-template #empty><cck-tooltip-content></cck-tooltip-content></ng-template>
  `,
})
class Host {
  readonly title = 'Autosave';
}

describe('Rich tooltip closed description', () => {
  beforeEach(stubOverlayApis);
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    { row: 'text only, no element', label: 'Text', expected: 'Copy the link' },
    { row: 'title and description', label: 'Parts', expected: 'Autosave Saved as you type.' },
    { row: 'parts with text beside them', label: 'Beside', expected: 'Autosave' },
    { row: 'an arrow', label: 'Arrow', expected: null },
    { row: 'another element', label: 'Bold', expected: null },
    { row: 'nothing', label: 'Empty', expected: null },
  ])('$row', async ({ label, expected }) => {
    const { fixture } = await render(Host);
    await fixture.whenStable();
    const trigger = screen.getByRole('button', { name: label });
    const id = trigger.getAttribute('aria-describedby');
    if (expected === null) {
      expect(id).toBeNull();
      return;
    }
    expect(document.getElementById(id ?? '')?.textContent).toBe(expected);
  });
});
