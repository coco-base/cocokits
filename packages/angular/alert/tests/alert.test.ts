import { render } from '@testing-library/angular';
import { alertAnatomy } from '@cocokits/machines/alert';
import { describe, expect, it } from 'vitest';
import { CckSvgIconImports } from '../../svg-icon';
import { CckAlert, CckAlertImports } from '../index';

const imports = [...CckAlertImports, ...CckSvgIconImports];
const { classes } = alertAnatomy;

const full = `
<cck-alert id="r" class="extra" aria-label="x">
  <cck-alert-icon id="i" class="extra"><cck-svg-icon iconName="info" /></cck-alert-icon>
  <cck-alert-content id="c" class="extra">
    <div cckAlertTitle id="t" class="extra">Title</div>
    <cck-alert-description id="d" class="extra">Text</cck-alert-description>
    <cck-alert-actions id="a" class="extra"><button>Undo</button></cck-alert-actions>
  </cck-alert-content>
</cck-alert>`;

function byId(container: HTMLElement, id: string): HTMLElement {
  const el = container.querySelector<HTMLElement>(`#${id}`);
  if (!el) throw new Error(`no #${id}`);
  return el;
}

describe('CckAlert parts', () => {
  it('renders the six parts with their class, the author class, id and aria-label', async () => {
    const { container } = await render(full, { imports });
    const expected = {
      r: classes.root,
      i: classes.icon,
      c: classes.content,
      t: classes.title,
      d: classes.description,
      a: classes.actions,
    };
    for (const [id, cls] of Object.entries(expected)) {
      expect([...byId(container, id).classList].sort(), id).toEqual([cls, 'extra'].sort());
    }
    expect(byId(container, 'r').getAttribute('aria-label')).toBe('x');
  });

  it('nests title, description and actions in the content and the content in the root', async () => {
    const { container } = await render(full, { imports });
    expect(byId(container, 'c').parentElement).toBe(byId(container, 'r'));
    for (const id of ['t', 'd', 'a']) expect(byId(container, id).parentElement).toBe(byId(container, 'c'));
  });

  it('adds no tabindex, style, aria-live or data-* from the base', async () => {
    const { container } = await render(full, { imports });
    for (const id of ['r', 'i', 'c', 't', 'd', 'a']) {
      const names = Array.from(byId(container, id).attributes, (a) => a.name);
      expect(
        names.filter((n) => n === 'tabindex' || n === 'style' || n === 'aria-live' || n.startsWith('data-')),
        id,
      ).toEqual([]);
    }
  });

  it('exports the root under cckAlert', async () => {
    const { fixture } = await render(`<cck-alert #a="cckAlert"></cck-alert>`, { imports });
    expect(fixture.debugElement.children[0]?.injector.get(CckAlert)).toBeInstanceOf(CckAlert);
  });
});

describe('CckAlert role', () => {
  it.each([
    ['<cck-alert></cck-alert>', 'alert'],
    ['<cck-alert role="alert"></cck-alert>', 'alert'],
    ['<cck-alert role="status"></cck-alert>', 'status'],
    ['<cck-alert role="none"></cck-alert>', null],
    [`<cck-alert [role]="'none'"></cck-alert>`, null],
  ])('%s renders role %s', async (template, role) => {
    const { container } = await render(template, { imports });
    expect(byId2(container).getAttribute('role')).toBe(role);
  });

  it('changes the attribute in place', async () => {
    const { container, rerender } = await render(`<cck-alert [role]="role"></cck-alert>`, {
      imports,
      componentProperties: { role: 'alert' },
    });
    const el = byId2(container);
    expect(el.getAttribute('role')).toBe('alert');
    await rerender({ componentProperties: { role: 'status' } });
    expect(el.getAttribute('role')).toBe('status');
    await rerender({ componentProperties: { role: 'none' } });
    expect(el.getAttribute('role')).toBeNull();
  });
});

function byId2(container: HTMLElement): HTMLElement {
  const el = container.querySelector<HTMLElement>('cck-alert');
  if (!el) throw new Error('no alert');
  return el;
}

describe('CckAlert icon', () => {
  it('is aria-hidden', async () => {
    const { container } = await render(full, { imports });
    expect(byId(container, 'i').getAttribute('aria-hidden')).toBe('true');
  });
});
