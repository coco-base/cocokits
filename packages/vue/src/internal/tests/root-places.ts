/** What a component is rendered in: the page or a shadow root. */
export type Place = Document | ShadowRoot;

/** The five places of the focus tests: the modes of the shadow roots in each other, from the page in. */
export const PLACES: readonly { readonly modes: readonly ShadowRootMode[] }[] = [
  { modes: [] },
  { modes: ['open'] },
  { modes: ['closed'] },
  { modes: ['open', 'closed'] },
  { modes: ['closed', 'open'] },
];

/** Puts a container in the page, in shadow roots of these modes in each other. `getRootNode()` of it is the place. */
export function containerIn(modes: readonly ShadowRootMode[]): HTMLElement {
  let container = document.body.appendChild(document.createElement('div'));
  container.dataset.place = '';
  for (const mode of modes) container = container.attachShadow({ mode }).appendChild(document.createElement('div'));
  return container;
}

/** The first element of the place that matches, with this text if one is given; fails the test when there is none. */
export function findIn(place: Place, selector: string, text?: string): HTMLElement {
  const found = [...place.querySelectorAll<HTMLElement>(selector)].find(
    (element) => text === undefined || element.textContent.trim() === text,
  );
  if (!found) throw new Error(`Nothing matches ${selector} ${text ?? ''}`);
  return found;
}
