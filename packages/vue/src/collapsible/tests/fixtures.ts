import { h, type VNode } from 'vue';
import { CollapsibleContent, CollapsibleIndicator, CollapsibleRoot, CollapsibleTrigger } from '../index';

export { mountView } from '../../internal/tests/mount-helpers';

/** The options of {@link collapsibleView}. */
export interface CollapsibleViewOptions {
  /** Props and listeners of the root. */
  readonly root?: Record<string, unknown>;
  /** Props of the trigger. */
  readonly trigger?: Record<string, unknown>;
  /** Props of the content. */
  readonly content?: Record<string, unknown>;
}

/** Two buttons of the page around a collapsible; the content holds a link and a named field. */
export function collapsibleView(options: CollapsibleViewOptions = {}): () => VNode[] {
  return () => [
    h('button', 'before'),
    h('form', null, [
      h(CollapsibleRoot, options.root ?? {}, () => [
        h(CollapsibleTrigger, options.trigger ?? {}, () => ['Details', h(CollapsibleIndicator)]),
        h(CollapsibleContent, options.content ?? {}, () => [
          h('a', { href: '#rates' }, 'Rates'),
          h('input', { name: 'note', 'aria-label': 'Note' }),
        ]),
      ]),
    ]),
    h('button', 'after'),
  ];
}
