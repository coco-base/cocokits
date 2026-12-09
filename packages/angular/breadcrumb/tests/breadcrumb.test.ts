import { Component, signal } from '@angular/core';
import { render } from '@testing-library/angular';
import { breadcrumbAnatomy, breadcrumbMeta } from '@cocokits/machines/breadcrumb';
import { describe, expect, it } from 'vitest';
import { CckBreadcrumbImports } from '../index';

const imports = [...CckBreadcrumbImports];
const { classes } = breadcrumbAnatomy;
const el = (selector: string): Element => {
  const found = document.querySelector(selector);
  if (!found) throw new Error(`missing ${selector}`);
  return found;
};

const FULL = `
  <nav cckBreadcrumb id="r" class="mine">
    <ol cckBreadcrumbList id="l">
      <li cckBreadcrumbItem id="i"><a cckBreadcrumbLink id="k" href="/" title="Start">Home</a></li>
      <li cckBreadcrumbSeparator id="s"></li>
      <li cckBreadcrumbItem><cck-breadcrumb-ellipsis id="e" /></li>
      <li cckBreadcrumbSeparator>/</li>
      <li cckBreadcrumbItem><cck-breadcrumb-page id="p">Order</cck-breadcrumb-page></li>
    </ol>
  </nav>`;

describe('Breadcrumb parts', () => {
  it('renders the seven parts on their elements with their classes and the nesting', async () => {
    await render(FULL, { imports });
    const rows: readonly [string, string, string][] = [
      ['r', 'nav', classes.root],
      ['l', 'ol', classes.list],
      ['i', 'li', classes.item],
      ['k', 'a', classes.link],
      ['p', 'cck-breadcrumb-page', classes.page],
      ['s', 'li', classes.separator],
      ['e', 'cck-breadcrumb-ellipsis', classes.ellipsis],
    ];
    for (const [id, tag, cls] of rows) {
      const node = el(`#${id}`);
      expect(node.tagName.toLowerCase()).toBe(tag);
      expect(node.classList.contains(cls)).toBe(true);
      for (const name of ['tabindex', 'style', 'role']) expect(node.hasAttribute(name)).toBe(false);
      expect([...node.attributes].filter((a) => a.name.startsWith('data-'))).toEqual([]);
    }
    expect(el('#r').classList.contains('mine')).toBe(true);
    expect(el('#k').getAttribute('title')).toBe('Start');
    expect(el('#r > #l')).toBeTruthy();
    expect(el('#l > #i > #k')).toBeTruthy();
    expect(el('#l > #s')).toBeTruthy();
    expect(breadcrumbMeta.defaultElements).toMatchObject({ root: 'nav', list: 'ol', item: 'li', link: 'a' });
  });
});

describe('Breadcrumb name', () => {
  const rows: readonly { name: string; attrs: string; label: string | null; labelledby: string | null }[] = [
    { name: 'nothing', attrs: '', label: 'Breadcrumb', labelledby: null },
    { name: 'aria-label', attrs: 'aria-label="Folder path"', label: 'Folder path', labelledby: null },
    { name: 'aria-labelledby', attrs: 'aria-labelledby="where"', label: null, labelledby: 'where' },
    {
      name: 'both',
      attrs: 'aria-label="Folder path" aria-labelledby="where"',
      label: 'Folder path',
      labelledby: 'where',
    },
    { name: 'empty aria-label', attrs: 'aria-label=""', label: 'Breadcrumb', labelledby: null },
  ];

  it.each(rows)('follows the name table: $name', async ({ attrs, label, labelledby }) => {
    await render(`<nav cckBreadcrumb ${attrs}></nav>`, { imports });
    const nav = el('nav');
    expect(nav.getAttribute('aria-label')).toBe(label);
    expect(nav.getAttribute('aria-labelledby')).toBe(labelledby);
  });

  it('changes in place when aria-label, aria-labelledby or labels change', async () => {
    @Component({
      imports,
      template: `<nav cckBreadcrumb [aria-label]="label()" [aria-labelledby]="by()" [labels]="labels()"></nav>`,
    })
    class Host {
      readonly label = signal<string | undefined>(undefined);
      readonly by = signal<string | undefined>(undefined);
      readonly labels = signal<{ root: string } | undefined>(undefined);
    }
    const { fixture } = await render(Host);
    const host = fixture.componentInstance;
    const nav = el('nav');
    host.labels.set({ root: 'Brotkrumen' });
    fixture.detectChanges();
    expect(nav.getAttribute('aria-label')).toBe('Brotkrumen');
    host.label.set('Mine');
    fixture.detectChanges();
    expect(nav.getAttribute('aria-label')).toBe('Mine');
    host.label.set(undefined);
    host.by.set('where');
    fixture.detectChanges();
    expect(nav.getAttribute('aria-label')).toBeNull();
    expect(nav.getAttribute('aria-labelledby')).toBe('where');
    host.by.set(undefined);
    fixture.detectChanges();
    expect(nav.getAttribute('aria-label')).toBe('Brotkrumen');
    expect(nav.getAttribute('aria-labelledby')).toBeNull();
  });
});
