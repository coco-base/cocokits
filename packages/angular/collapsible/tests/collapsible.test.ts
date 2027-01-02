import { Component, signal, type DebugElement } from '@angular/core';
import { By } from '@angular/platform-browser';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { CckCollapsible, CckCollapsibleContent, CckCollapsibleImports } from '../index';
import { must } from './queries';

const imports = [...CckCollapsibleImports];

const BASIC = `
  <cck-collapsible [open]="open" (openChange)="changes($event)" (opened)="opened()" (closed)="closed()" [disabled]="disabled">
    <button cckCollapsibleTrigger>Details<cck-collapsible-indicator /></button>
    <cck-collapsible-content>Body</cck-collapsible-content>
  </cck-collapsible>`;

function basic(open = false, disabled = false) {
  return {
    template: BASIC,
    imports,
    componentProperties: { open, disabled, changes: vi.fn(), opened: vi.fn(), closed: vi.fn() },
  };
}

const mount = (props: ReturnType<typeof basic>) => render(props.template, props);
const trigger = (): HTMLElement => must(screen.getAllByRole('button', { hidden: true }).at(0));
const content = (): HTMLElement => must(document.querySelector<HTMLElement>('cck-collapsible-content'));

describe('Collapsible parts', () => {
  it('has the classes, state and ARIA of the anatomy, closed', async () => {
    const { container } = await mount(basic());
    const root = must(container.querySelector('cck-collapsible'));
    expect(root.className).toBe('cck-collapsible');
    expect(root.getAttribute('data-state')).toBe('closed');
    expect(root.hasAttribute('data-disabled')).toBe(false);
    expect(root.hasAttribute('disabled')).toBe(false);
    expect(trigger().className).toBe('cck-collapsible__trigger');
    expect(trigger().getAttribute('type')).toBe('button');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(trigger().getAttribute('aria-controls')).toBe(content().id);
    expect(content().id).not.toBe('');
    expect(content().className).toBe('cck-collapsible__content');
    expect(content().hidden).toBe(true);
    expect(content().getAttribute('data-state')).toBe('closed');
    const indicator = must(container.querySelector('cck-collapsible-indicator'));
    expect(indicator.className).toBe('cck-collapsible__indicator');
    expect(indicator.getAttribute('aria-hidden')).toBe('true');
    expect(indicator.getAttribute('data-state')).toBe('closed');
    expect(indicator.querySelector('.cck-svg-icon')?.getAttribute('data-icon')).toBe('chevron-down');
  });

  it('is open at the start with `open`, and carries data-disabled on root, trigger and content', async () => {
    const { container } = await mount(basic(true, true));
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(content().hidden).toBe(false);
    expect(content().textContent).toContain('Body');
    expect(container.querySelector('cck-collapsible')?.getAttribute('data-disabled')).toBe('');
    expect(trigger().getAttribute('data-disabled')).toBe('');
    expect(trigger().hasAttribute('disabled')).toBe(true);
    expect(content().getAttribute('data-disabled')).toBe('');
  });

  it('shows the own content of the indicator instead of the theme icon', async () => {
    const { container } = await render(
      `<cck-collapsible><button cckCollapsibleTrigger>x<cck-collapsible-indicator>+</cck-collapsible-indicator></button>
       <cck-collapsible-content>b</cck-collapsible-content></cck-collapsible>`,
      { imports },
    );
    const indicator = must(container.querySelector('cck-collapsible-indicator'));
    expect(indicator.textContent).toBe('+');
    expect(indicator.querySelector('.cck-svg-icon')).toBeNull();
  });
});

describe('Collapsible state and outputs', () => {
  it('toggles on a click, with one openChange and one opened or closed per click', async () => {
    const user = userEvent.setup();
    const props = basic();
    await mount(props);
    const { changes, opened, closed } = props.componentProperties;
    await user.click(trigger());
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(content().getAttribute('data-state')).toBe('open');
    expect(content().hidden).toBe(false);
    expect([changes.mock.calls, opened.mock.calls.length, closed.mock.calls.length]).toEqual([[[true]], 1, 0]);
    await user.click(trigger());
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect([changes.mock.calls.length, opened.mock.calls.length, closed.mock.calls.length]).toEqual([2, 1, 1]);
  });

  it('fires nothing for a bound write, and shows it', async () => {
    const props = basic();
    const { rerender } = await mount(props);
    await rerender({ componentProperties: { ...props.componentProperties, open: true } });
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    const { changes, opened, closed } = props.componentProperties;
    expect([changes.mock.calls.length, opened.mock.calls.length, closed.mock.calls.length]).toEqual([0, 0, 0]);
  });

  it('writes through the exported instance: openChange once, opened and closed never', async () => {
    const changes = vi.fn();
    const opened = vi.fn();
    const { fixture } = await render(
      `<cck-collapsible #c="cckCollapsible" (openChange)="changes($event)" (opened)="opened()">
        <button cckCollapsibleTrigger>x</button><cck-collapsible-content>b</cck-collapsible-content>
      </cck-collapsible>`,
      { imports, componentProperties: { changes, opened } },
    );
    const instance = fixture.debugElement.children[0].injector.get(CckCollapsible);
    instance.open.set(true);
    await fixture.whenStable();
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(changes).toHaveBeenCalledTimes(1);
    expect(opened).not.toHaveBeenCalled();
  });

  it('follows two-way binding', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(
      `<cck-collapsible [(open)]="state"><button cckCollapsibleTrigger>x</button>
       <cck-collapsible-content>b</cck-collapsible-content></cck-collapsible>`,
      { imports, componentProperties: { state: signal(false) } },
    );
    await user.click(trigger());
    expect((fixture.componentInstance as unknown as { state: () => boolean }).state()).toBe(true);
  });

  it('changes nothing after preventDefault() in the click handler of the author', async () => {
    const user = userEvent.setup();
    const props = basic();
    await render(
      `<cck-collapsible (opened)="opened()"><button cckCollapsibleTrigger (click)="$event.preventDefault()">x</button>
       <cck-collapsible-content>b</cck-collapsible-content></cck-collapsible>`,
      { imports, componentProperties: props.componentProperties },
    );
    await user.click(trigger());
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(props.componentProperties.opened).not.toHaveBeenCalled();
  });

  it('does nothing on a click while disabled', async () => {
    const user = userEvent.setup();
    const props = basic(false, true);
    await mount(props);
    await user.click(trigger());
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(props.componentProperties.changes).not.toHaveBeenCalled();
  });

  it('toggles with Enter and Space', async () => {
    const user = userEvent.setup();
    await mount(basic());
    trigger().focus();
    await user.keyboard('{Enter}');
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    await user.keyboard(' ');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });
});

@Component({
  selector: 'app-counter',
  template: `<span class="count">{{ n }}</span>`,
})
class Counter {
  protected static created = 0;
  protected readonly n = ++Counter.created;
}

describe('Collapsible closed content', () => {
  const form = `<form><cck-collapsible [open]="open"><button type="button" cckCollapsibleTrigger>x</button>
    <cck-collapsible-content [forceMount]="keep"><input name="field" value="v" /></cck-collapsible-content>
    </cck-collapsible></form>`;

  it('has no child element and no text while closed, and no field in the form', async () => {
    await render(form, { imports, componentProperties: { open: false, keep: false } });
    expect(content().childElementCount).toBe(0);
    expect(content().textContent.trim()).toBe('');
    expect([...new FormData(must(document.querySelector('form'))).keys()]).toEqual([]);
  });

  it('keeps the children from the first render with forceMount, so the field is in the form', async () => {
    await render(form, { imports, componentProperties: { open: false, keep: true } });
    expect(content().hidden).toBe(true);
    expect(content().querySelector('input')).not.toBeNull();
    expect([...new FormData(must(document.querySelector('form'))).keys()]).toEqual(['field']);
  });

  it('keeps the child component instance and its state across close and open', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(
      `<cck-collapsible [open]="true"><button cckCollapsibleTrigger>x</button>
       <cck-collapsible-content><app-counter /></cck-collapsible-content></cck-collapsible>`,
      { imports: [...imports, Counter] },
    );
    const first = must(document.querySelector('.count')).textContent;
    await user.click(trigger());
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(content().hidden).toBe(true);
    await user.click(trigger());
    expect(must(document.querySelector('.count')).textContent).toBe(first);
  });
});

describe('Collapsible presence and size', () => {
  it('keeps the closing content shown until its exit animation has finished, then hides it', async () => {
    const user = userEvent.setup();
    const { fixture } = await mount(basic(true));
    const el = content();
    expect(el.style.getPropertyValue('--collapsible-content-height')).toBe('');
    let finish: () => void = () => undefined;
    const finished = new Promise<void>((resolve) => {
      finish = resolve;
    });
    el.getAnimations = () => [
      {
        finished,
        animationName: 'close',
        playState: 'running',
        effect: { getComputedTiming: () => ({ endTime: 200 }) },
      } as unknown as Animation,
    ];
    await user.click(trigger());
    expect(el.getAttribute('data-state')).toBe('closed');
    expect(el.hidden).toBe(false);
    expect(el.textContent).toContain('Body');
    expect(el.style.getPropertyValue('--collapsible-content-height')).toBe('0px');
    expect(el.style.getPropertyValue('--collapsible-content-width')).toBe('0px');
    finish();
    await finished;
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 0));
    fixture.detectChanges();
    expect(el.hidden).toBe(true);
    expect(el.childElementCount).toBe(0);
  });

  it('hides at once when no animation runs', async () => {
    const user = userEvent.setup();
    const { fixture } = await mount(basic(true));
    await user.click(trigger());
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(content().hidden).toBe(true);
  });
});

describe('Collapsible opened and closed before a render', () => {
  it('hides the content again, also when the open state was read between', async () => {
    const { fixture, debugElement } = await mount(basic());
    // The instance reads its open state for the props of the content, as a render of a parent alone does.
    const instance = must(debugElement.query(By.directive(CckCollapsibleContent)) as DebugElement | null)
      .componentInstance as unknown as { props: () => { hidden?: boolean } };
    trigger().click();
    expect(instance.props().hidden).not.toBe(true);
    trigger().click();
    await fixture.whenStable();
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(content().hidden).toBe(true);
    expect(content().textContent.trim()).toBe('');
  });
});

describe('Collapsible focus when closing', () => {
  const template = `
    <cck-collapsible [open]="open">
      <button cckCollapsibleTrigger id="head">Head</button>
      <cck-collapsible-content><button type="button" id="inner" (click)="open = false">Inner</button></cck-collapsible-content>
    </cck-collapsible>`;

  it('moves focus from inside the content to the trigger, for a click and for a bound value', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(
      `<cck-collapsible [(open)]="open">
        <button cckCollapsibleTrigger id="head">Head</button>
        <cck-collapsible-content><button type="button" id="inner">Inner</button>
          <button cckCollapsibleTrigger id="close">Close</button></cck-collapsible-content>
      </cck-collapsible>
      <button id="outside" (click)="open = false">Outside</button>`,
      { imports, componentProperties: { open: true } },
    );
    must(document.getElementById('inner')).focus();
    await user.click(must(document.getElementById('close')));
    await fixture.whenStable();
    expect(document.activeElement).toBe(document.getElementById('head'));
    await user.click(must(document.getElementById('head')));
    must(document.getElementById('inner')).focus();
    fixture.componentInstance.open = false;
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.activeElement).toBe(document.getElementById('head'));
  });

  it('does not move focus that is on the trigger or elsewhere, and never on opening', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(`${template}<button id="elsewhere">Elsewhere</button>`, {
      imports,
      componentProperties: { open: true },
    });
    must(document.getElementById('elsewhere')).focus();
    fixture.componentInstance.open = false;
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.activeElement).toBe(document.getElementById('elsewhere'));
    await user.click(must(document.getElementById('head')));
    expect(document.activeElement).toBe(document.getElementById('head'));
  });

  it('does not move focus to the trigger of a disabled collapsible', async () => {
    const { fixture } = await render(
      `<cck-collapsible disabled [open]="open">
        <button cckCollapsibleTrigger id="head">Head</button>
        <cck-collapsible-content><button type="button" id="inner">Inner</button></cck-collapsible-content>
      </cck-collapsible>`,
      { imports, componentProperties: { open: true } },
    );
    must(document.getElementById('inner')).focus();
    expect(document.activeElement).toBe(document.getElementById('inner'));
    fixture.componentInstance.open = false;
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.querySelector('cck-collapsible')?.getAttribute('data-state')).toBe('closed');
    expect(document.activeElement).not.toBe(document.getElementById('head'));
  });

  it('does not move focus when the only trigger is inside the content', async () => {
    const user = userEvent.setup();
    await render(
      `<cck-collapsible [open]="true"><cck-collapsible-content>
        <button cckCollapsibleTrigger id="only">Close</button></cck-collapsible-content></cck-collapsible>`,
      { imports },
    );
    await user.click(must(document.getElementById('only')));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(document.activeElement).toBe(document.body);
  });
});

describe('Collapsible several triggers, nesting and a Button', () => {
  it('lets every trigger toggle the one state and carry the same ARIA', async () => {
    const user = userEvent.setup();
    await render(
      `<cck-collapsible><button cckCollapsibleTrigger>A</button><cck-collapsible-content>c</cck-collapsible-content>
       <button cckCollapsibleTrigger>B</button></cck-collapsible>`,
      { imports },
    );
    await user.click(screen.getByRole('button', { name: 'B' }));
    for (const name of ['A', 'B']) {
      expect(screen.getByRole('button', { name }).getAttribute('aria-expanded')).toBe('true');
    }
  });

  it('gives a part to its nearest root', async () => {
    const user = userEvent.setup();
    await render(
      `<cck-collapsible [open]="true"><button cckCollapsibleTrigger>Outer</button>
        <cck-collapsible-content>
          <cck-collapsible><button cckCollapsibleTrigger>Inner</button><cck-collapsible-content>deep</cck-collapsible-content></cck-collapsible>
        </cck-collapsible-content></cck-collapsible>`,
      { imports },
    );
    await user.click(screen.getByRole('button', { name: 'Inner' }));
    expect(screen.getByRole('button', { name: 'Inner' }).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('button', { name: 'Outer' }).getAttribute('aria-expanded')).toBe('true');
    const [outer, inner] = document.querySelectorAll('cck-collapsible');
    expect(outer.getAttribute('data-state')).toBe('open');
    expect(inner.getAttribute('data-state')).toBe('open');
  });

  it('adds its class next to the class of the author', async () => {
    await render(
      `<cck-collapsible><button class="mine" cckCollapsibleTrigger>x</button>
       <cck-collapsible-content class="mine">c</cck-collapsible-content></cck-collapsible>`,
      { imports },
    );
    expect(trigger().className).toContain('cck-collapsible__trigger');
    expect(trigger().className).toContain('mine');
    expect(content().className).toContain('mine');
  });
});
