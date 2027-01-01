import { Component, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { CckLoadingView } from '../src/index';
import { deferred, LoadingList, type ListInput } from './loading-fixtures';

abstract class Host {
  readonly items = signal<ListInput>([]);
  readonly loading = signal(true);
}

const LIST = '<loading-list [items]="items()" [loading]="loading()">';
const imports = [CckLoadingView, LoadingList];

@Component({ imports, template: `${LIST}</loading-list>` })
class DefaultHost extends Host {}

@Component({ imports, template: `${LIST}<ng-template cckLoadingView><b>Own</b></ng-template></loading-list>` })
class OwnHost extends Host {}

@Component({ imports, template: `${LIST}<ng-template cckLoadingView></ng-template></loading-list>` })
class EmptyHost extends Host {}

@Component({
  imports,
  template: `${LIST}<section><ng-template cckLoadingView><b>Nested</b></ng-template></section></loading-list>`,
})
class NestedHost extends Host {}

@Component({
  imports,
  template: `${LIST}@if (own()) {<ng-template cckLoadingView><b>Own</b></ng-template>}</loading-list>`,
})
class ToggledHost extends Host {
  readonly own = signal(false);
}

async function mount<T extends Host>(type: new () => T): Promise<{ fixture: ComponentFixture<T>; root: HTMLElement }> {
  const fixture = TestBed.createComponent(type);
  await fixture.whenStable();
  return { fixture, root: fixture.nativeElement as HTMLElement };
}

const viewOf = (root: HTMLElement): Element | null => root.querySelector('.loading-view');

describe('CckLoadingView', () => {
  it('leaves the default view when there is no override', async () => {
    const { root } = await mount(DefaultHost);
    expect(viewOf(root)?.querySelector('.loading-indicator')?.getAttribute('aria-hidden')).toBe('true');
    expect(viewOf(root)?.textContent.trim()).toBe('Loading…');
  });

  it('replaces the indicator and the text of the default view', async () => {
    const { root } = await mount(OwnHost);
    expect(viewOf(root)?.textContent.trim()).toBe('Own');
    expect(root.querySelector('.loading-indicator')).toBeNull();
  });

  it('removes the loading view when it is empty', async () => {
    const { fixture, root } = await mount(EmptyHost);
    expect(viewOf(root)).toBeNull();
    expect(root.textContent.trim()).toBe('');
    fixture.componentInstance.items.set(['Berlin']);
    await fixture.whenStable();
    expect(root.querySelectorAll('.item')).toHaveLength(1);
    expect(viewOf(root)).toBeNull();
  });

  it.each([
    { title: 'the default view', host: DefaultHost, text: 'Loading…' },
    { title: 'the override', host: OwnHost, text: 'Own' },
  ])('shows $title after the kept items while new data loads, and removes it after', async ({ host, text }) => {
    const { fixture, root } = await mount<Host>(host);
    const { items, loading } = fixture.componentInstance;
    loading.set(false);
    items.set(['Berlin', 'Paris']);
    await fixture.whenStable();
    expect(viewOf(root)).toBeNull();

    const next = deferred<readonly string[]>();
    items.set(next.promise);
    await fixture.whenStable();
    const rows = Array.from(root.querySelector('loading-list')?.children ?? []);
    expect(rows.map((row) => row.textContent.trim())).toEqual(['Berlin', 'Paris', text]);
    expect(rows.at(-1)).toBe(viewOf(root));

    next.resolve(['Rome']);
    await next.promise;
    await fixture.whenStable();
    expect(Array.from(root.querySelectorAll('.item'), (item) => item.textContent)).toEqual(['Rome']);
    expect(viewOf(root)).toBeNull();
  });

  it('is not read from inside another element in the content', async () => {
    const { root } = await mount(NestedHost);
    expect(viewOf(root)?.textContent.trim()).toBe('Loading…');
  });

  it('applies when it is added and removed while loading', async () => {
    const { fixture, root } = await mount(ToggledHost);
    expect(viewOf(root)?.textContent.trim()).toBe('Loading…');
    fixture.componentInstance.own.set(true);
    await fixture.whenStable();
    expect(viewOf(root)?.textContent.trim()).toBe('Own');
    fixture.componentInstance.own.set(false);
    await fixture.whenStable();
    expect(viewOf(root)?.textContent.trim()).toBe('Loading…');
  });
});
