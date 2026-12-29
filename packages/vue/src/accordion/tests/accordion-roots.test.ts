// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/vue';
import { h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { AccordionContent, AccordionHeader, AccordionItem, AccordionRoot, AccordionTrigger } from '../index';
import { PLACES, containerIn, findIn, type Place } from '../../internal/tests/root-places';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

describe.each(PLACES)('An accordion in roots $modes', ({ modes }) => {
  it('moves the focus to the trigger when code closes the content that holds it', async () => {
    const container = containerIn(modes);
    const open = ref(true);
    render(
      {
        render: () =>
          h(AccordionRoot, { type: 'single', collapsible: true, modelValue: open.value ? 'a' : '' }, () =>
            h(AccordionItem, { value: 'a' }, () => [
              h(AccordionHeader, null, () => h(AccordionTrigger, null, () => 'Title')),
              h(AccordionContent, null, () => h('button', { id: 'inside' }, 'Inside')),
            ]),
          ),
      },
      { container },
    );
    await nextTick();
    const root = container.getRootNode() as Place;
    const inside = findIn(root, '#inside');
    inside.focus();
    expect(root.activeElement).toBe(inside);
    open.value = false;
    await nextTick();
    expect(root.activeElement).toBe(findIn(root, '.cck-accordion__trigger'));
  });
});
