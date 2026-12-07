import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { Host } from './fixtures';
import { item } from './queries';

describe('Tree keyboard', () => {
  it('walks the nodes with the arrow keys, Home and End, and skips a disabled node', async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.expanded.set(['docs']);
    await fixture.whenStable();
    const user = userEvent.setup();
    item('src').focus();
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(item('docs'));
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(item('guide'));
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(item('later'));
    await user.keyboard('{ArrowDown}');
    expect(document.activeElement).toBe(item('later'));
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(document.activeElement).toBe(item('docs'));
    await user.keyboard('{Home}');
    expect(document.activeElement).toBe(item('src'));
    await user.keyboard('{End}');
    expect(document.activeElement).toBe(item('later'));
    expect(item('lock').getAttribute('aria-disabled')).toBe('true');
  });

  it('opens with ArrowRight, closes and goes to the parent with ArrowLeft', async () => {
    const { fixture } = await render(Host);
    const user = userEvent.setup();
    item('src').focus();
    await user.keyboard('{ArrowRight}');
    expect(item('src').getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(item('src'));
    await user.keyboard('{ArrowRight}');
    expect(document.activeElement).toBe(item('app'));
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(item('src'));
    await user.keyboard('{ArrowLeft}');
    expect(item('src').getAttribute('aria-expanded')).toBe('false');
    await user.keyboard('{ArrowLeft}');
    expect(document.activeElement).toBe(item('src'));
    expect(fixture.componentInstance.expanded()).toEqual([]);
  });

  it('opens the siblings with the star key in one change', async () => {
    const { fixture } = await render(Host);
    const user = userEvent.setup();
    item('docs').focus();
    await user.keyboard('*');
    expect(fixture.componentInstance.expanded()).toEqual(['src', 'docs', 'later']);
    expect(fixture.componentInstance.log).toEqual(['expanded src,docs,later']);
  });

  it('selects with Space, clicks with Enter and never opens with Space', async () => {
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    host.mode.set('multiple');
    await fixture.whenStable();
    const user = userEvent.setup();
    item('docs').focus();
    await user.keyboard(' ');
    expect(host.value()).toEqual(['docs']);
    expect(item('docs').getAttribute('aria-expanded')).toBe('false');
    await user.keyboard(' ');
    expect(host.value()).toEqual([]);
    await user.keyboard('{Enter}');
    expect(host.value()).toEqual(['docs']);
    expect(item('docs').getAttribute('aria-expanded')).toBe('true');
  });

  it('finds a node by typed characters', async () => {
    const { fixture } = await render(Host);
    fixture.componentInstance.expanded.set(['src']);
    await fixture.whenStable();
    const user = userEvent.setup();
    item('src').focus();
    await user.keyboard('in');
    expect(document.activeElement).toBe(item('index'));
  });
});
