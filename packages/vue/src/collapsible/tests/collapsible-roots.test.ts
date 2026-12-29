// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/vue';
import { h, nextTick, ref } from 'vue';
import { afterEach, describe, expect, it } from 'vitest';
import { CollapsibleContent, CollapsibleRoot, CollapsibleTrigger } from '../index';
import { PLACES, containerIn, findIn, type Place } from '../../internal/tests/root-places';

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
});

describe.each(PLACES)('A collapsible in roots $modes', ({ modes }) => {
  it('moves the focus to the trigger when code closes the content that holds it', async () => {
    const container = containerIn(modes);
    const open = ref(true);
    render(
      {
        render: () =>
          h(CollapsibleRoot, { open: open.value }, () => [
            h(CollapsibleTrigger, null, () => 'Title'),
            h(CollapsibleContent, null, () => h('button', { id: 'inside' }, 'Inside')),
          ]),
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
    expect(root.activeElement).toBe(findIn(root, '.cck-collapsible__trigger'));
  });
});
