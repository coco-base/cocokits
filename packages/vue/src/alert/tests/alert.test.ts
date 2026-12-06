// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/vue';
import { h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { alertAnatomy, alertMeta } from '@cocokits/machines/alert';
import * as entry from '../index';
import { AlertActions, AlertContent, AlertDescription, AlertIcon, AlertRoot, AlertTitle } from '../index';
import { fullAlert, mountView, pick } from './fixtures';

afterEach(cleanup);

describe('Alert (rendered contract)', () => {
  it('exports the six parts', () => {
    expect(Object.keys(entry).sort()).toEqual(
      ['AlertActions', 'AlertContent', 'AlertDescription', 'AlertIcon', 'AlertRoot', 'AlertTitle'].sort(),
    );
  });

  it('renders each part with its class on its default element, with the author attributes beside', () => {
    const { container } = mountView(() => fullAlert());
    const expected: [string, string, string][] = [
      ['#root', 'root', alertMeta.defaultElements?.root ?? 'div'],
      ['#icon', 'icon', alertMeta.defaultElements?.icon ?? 'span'],
      ['#content', 'content', 'div'],
      ['#title', 'title', 'div'],
      ['#description', 'description', 'div'],
      ['#actions-in', 'actions', 'div'],
      ['#actions-end', 'actions', 'div'],
    ];
    for (const [selector, part, tag] of expected) {
      const element = pick(container, selector);
      expect(element.tagName.toLowerCase()).toBe(tag);
      expect(element.classList.contains(alertAnatomy.classes[part as 'root'])).toBe(true);
    }
    const root = pick(container, '#root');
    expect(root.className).toBe('cck-alert mine');
    expect(root.getAttribute('aria-label')).toBe('Note');
    expect(root.getAttributeNames().sort()).toEqual(['aria-label', 'class', 'id', 'role']);
  });

  it('adds no tabindex, style, aria-live or data attribute from the base', () => {
    const { container } = mountView(() => fullAlert());
    for (const element of container.querySelectorAll('[id]')) {
      const names = element.getAttributeNames();
      expect(
        names.filter((n) => n === 'tabindex' || n === 'style' || n === 'aria-live' || n.startsWith('data-')),
      ).toEqual([]);
    }
  });

  it('nests the parts as the anatomy says', () => {
    const { container } = mountView(() => fullAlert());
    expect(pick(container, '#icon').parentElement).toBe(pick(container, '#root'));
    expect(pick(container, '#content').parentElement).toBe(pick(container, '#root'));
    expect(pick(container, '#title').parentElement).toBe(pick(container, '#content'));
    expect(pick(container, '#description').parentElement).toBe(pick(container, '#content'));
    expect(pick(container, '#actions-in').parentElement).toBe(pick(container, '#content'));
    expect(pick(container, '#actions-end').parentElement).toBe(pick(container, '#root'));
  });

  it('renders a part written without a root', () => {
    const { container } = mountView(() => [
      h(AlertTitle, null, () => 'Title'),
      h(AlertIcon),
      h(AlertContent),
      h(AlertDescription),
      h(AlertActions),
    ]);
    for (const part of ['title', 'icon', 'content', 'description', 'actions'] as const) {
      expect(pick(container, `.${alertAnatomy.classes[part]}`)).toBeTruthy();
    }
  });

  it.each([
    [undefined, 'alert'],
    ['alert', 'alert'],
    ['status', 'status'],
    ['none', null],
  ] as const)('role %s renders %s', (role, attribute) => {
    const { container } = mountView(() => h(AlertRoot, { role }));
    expect(pick(container, '.cck-alert').getAttribute('role')).toBe(attribute);
  });

  it('changes the role in place', async () => {
    const role = ref<'alert' | 'status' | 'none'>('alert');
    const { container } = mountView(() => h(AlertRoot, { role: role.value }));
    const root = pick(container, '.cck-alert');
    const seen: (string | null)[] = [root.getAttribute('role')];
    for (const next of ['status', 'none'] as const) {
      role.value = next;
      await nextTick();
      seen.push(root.getAttribute('role'));
    }
    expect(seen).toEqual(['alert', 'status', null]);
    expect(pick(container, '.cck-alert')).toBe(root);
  });

  it('hides the icon and leaves the text as the accessible text', () => {
    const { container } = mountView(() =>
      h(AlertRoot, null, () => [h(AlertIcon, null, () => h('svg')), h(AlertDescription, null, () => 'Careful')]),
    );
    expect(pick(container, '.cck-alert__icon').getAttribute('aria-hidden')).toBe('true');
    expect(screen.getByRole('alert').textContent).toBe('Careful');
  });
});
