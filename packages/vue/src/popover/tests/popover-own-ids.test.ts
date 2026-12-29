// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/vue';
import { h, shallowRef } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PopoverContent, PopoverDescription, PopoverRoot, PopoverTitle, PopoverTrigger } from '../index';
import { mountView, settle, stubOverlayBrowser } from './fixtures';

beforeEach(stubOverlayBrowser);
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

type Own = string | null | undefined;

async function mountContent(initial: Record<string, Own>) {
  const props = shallowRef(initial);
  mountView(() => [
    h(PopoverRoot, { open: true }, () => [
      h(PopoverTrigger, null, () => 'Open'),
      h(PopoverContent, props.value, () => [
        h(PopoverTitle, null, () => 'Title'),
        h(PopoverDescription, null, () => 'Text'),
      ]),
    ]),
  ]);
  await settle();
  return props;
}
const own = (value: Own): Record<string, Own> => ({ 'aria-labelledby': value, 'aria-describedby': value });
const references = (): (string | null)[] => {
  const element = screen.getByRole('dialog');
  return [element.getAttribute('aria-labelledby'), element.getAttribute('aria-describedby')];
};
const partIds = (): string[] => [screen.getByText('Title').id, screen.getByText('Text').id];

describe("the author's own ids on PopoverContent", () => {
  it('win over the title and the description, and the parts are used again without them', async () => {
    const props = await mountContent({});
    expect(references()).toEqual(partIds());
    for (const value of ['name', 'changed', undefined, 'again', null, 'again', '']) {
      props.value = own(value);
      await settle();
      expect(references()).toEqual(value ? [value, value] : partIds());
    }
    props.value = own('name');
    await settle();
    props.value = {};
    await settle();
    expect(references()).toEqual(partIds());
  });

  it('win from the first render', async () => {
    await mountContent(own('name'));
    expect(references()).toEqual(['name', 'name']);
  });

  it('keep the title in front of an aria-label', async () => {
    await mountContent({ 'aria-label': 'Label' });
    expect(screen.getByRole('dialog', { name: 'Title' }).getAttribute('aria-label')).toBe('Label');
    expect(references()).toEqual(partIds());
  });
});
