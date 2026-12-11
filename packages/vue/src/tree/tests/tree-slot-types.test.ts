// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/vue';
import { afterEach, describe, expect, it } from 'vitest';
import TreeSlotTypes from './TreeSlotTypes.vue';

afterEach(cleanup);

// The type check (`vue-tsc -p tsconfig.spec.json`) proves the slot `nodes` carry the item type: `node.item.name`
// compiles and `node.item.missing` is an expected error. This test only mounts the component.
describe('Tree slot types', () => {
  it('renders nodes typed by the item type', () => {
    const view = render(TreeSlotTypes);
    expect(view.getAllByRole('treeitem').length).toBeGreaterThan(0);
  });
});
