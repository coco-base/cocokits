import { h, type VNode } from 'vue';
import { ProgressIndicator, ProgressLabel, ProgressRoot, ProgressTrack, ProgressValue } from '../index';

export { mountView, pick } from '../../internal/tests/mount-helpers';
export { view } from '../../internal/tests/mount-helpers';

/** A Progress with every part and a Label. */
export function example(props: Record<string, unknown> = {}): VNode {
  return h(ProgressRoot, props, () => [
    h(ProgressTrack, null, () => h(ProgressIndicator)),
    h(ProgressLabel, null, () => 'Upload'),
    h(ProgressValue),
  ]);
}

/** The root element of the rendered progress. */
export function rootOf(container: Element): HTMLElement {
  const element = container.querySelector<HTMLElement>('.cck-progress');
  if (!element) throw new Error('no root');
  return element;
}

/** One part element of the rendered progress. */
export function partOf(container: Element, name: string): HTMLElement {
  const element = container.querySelector<HTMLElement>(`.cck-progress__${name}`);
  if (!element) throw new Error(`no ${name}`);
  return element;
}
