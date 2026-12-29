import { signal } from '@angular/core';
import { render } from '@testing-library/angular';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CckCollapsibleImports } from '../index';
import { PLACES, containerIn, findIn, type Place } from '../../tests/root-places';

afterEach(() => {
  document.querySelectorAll('[data-place]').forEach((element) => {
    element.remove();
  });
});

describe.each(PLACES)('A collapsible in roots $modes', ({ modes }) => {
  it('moves the focus to the trigger when code closes the content that holds it', async () => {
    const open = signal(true);
    const { fixture } = await render(
      `<cck-collapsible [open]="open()">
        <button cckCollapsibleTrigger>Title</button>
        <cck-collapsible-content><button id="inside">Inside</button></cck-collapsible-content>
      </cck-collapsible>`,
      { imports: [...CckCollapsibleImports], componentProperties: { open } },
    );
    const container = containerIn(modes);
    container.append(fixture.nativeElement as HTMLElement);
    const root = container.getRootNode() as Place;
    const inside = findIn(root, '#inside');
    inside.focus();
    expect(root.activeElement).toBe(inside);
    open.set(false);
    await vi.waitFor(() => {
      expect(root.activeElement).toBe(findIn(root, '.cck-collapsible__trigger'));
    });
  });
});
