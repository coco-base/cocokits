// @vitest-environment jsdom
import { cleanup } from '@testing-library/vue';
import { h, ref, type Component } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { AlertActions, AlertContent, AlertDescription, AlertIcon, AlertRoot, AlertTitle } from '../index';
import { mountView, pick } from './fixtures';

afterEach(cleanup);

const parts: [string, Component, string][] = [
  ['root', AlertRoot as Component, 'cck-alert'],
  ['icon', AlertIcon as Component, 'cck-alert__icon'],
  ['content', AlertContent as Component, 'cck-alert__content'],
  ['title', AlertTitle as Component, 'cck-alert__title'],
  ['description', AlertDescription as Component, 'cck-alert__description'],
  ['actions', AlertActions as Component, 'cck-alert__actions'],
];

describe('Alert as, asChild and the exposed element', () => {
  it.each(parts)('%s renders the tag given to as, with its class', (_name, part, cls) => {
    const { container } = mountView(() => h(part, { as: 'section' }, () => 'Text'));
    const element = pick(container, `.${cls}`);
    expect(element.tagName).toBe('SECTION');
    expect(element.textContent).toBe('Text');
  });

  it.each(parts)('%s asChild merges onto the child and keeps its content', (_name, part, cls) => {
    const { container } = mountView(() =>
      h(part, { asChild: true, id: 'a', class: 'mine' }, () => h('h3', { id: 'own' }, 'Text')),
    );
    const element = pick(container, `.${cls}`);
    expect(element.tagName).toBe('H3');
    expect(element.id).toBe('own');
    expect(element.classList.contains('mine')).toBe(true);
    expect(element.textContent).toBe('Text');
  });

  it('keeps the role on the root with asChild and the heading title', () => {
    const { container } = mountView(() => [
      h(AlertRoot, { asChild: true, role: 'status' }, () => h('section')),
      h(AlertTitle, { as: 'h3' }, () => 'T'),
    ]);
    expect(pick(container, '.cck-alert').getAttribute('role')).toBe('status');
    expect(pick(container, 'h3.cck-alert__title')).toBeTruthy();
  });

  it.each(parts)('%s exposes its rendered element, plain and with asChild', (_name, part) => {
    const plain = ref<{ element: Element | null } | null>(null);
    const merged = ref<{ element: Element | null } | null>(null);
    const { container } = mountView(() => [
      h(part, { ref: plain, id: 'plain' }),
      h(part, { ref: merged, asChild: true, id: 'merged' }, () => h('section')),
    ]);
    expect(plain.value?.element).toBe(pick(container, '#plain'));
    expect(merged.value?.element).toBe(pick(container, 'section#merged'));
  });
});
