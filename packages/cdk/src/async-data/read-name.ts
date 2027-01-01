const TEXT_NODE = 3;
const ELEMENT_NODE = 1;

/** The text of the nodes, without the content that `aria-hidden` removes and without the control itself. */
function textOf(nodes: Iterable<Node>, control: Element | null): string {
  return Array.from(nodes, (node) => {
    if (node.nodeType === TEXT_NODE) return node.nodeValue ?? '';
    if (node.nodeType !== ELEMENT_NODE || node === control) return '';
    return (node as Element).getAttribute('aria-hidden') === 'true' ? '' : textOf(node.childNodes, control);
  }).join('');
}

/** The text of the elements, with a space between two of them and with every run of spaces as one. */
const joinTexts = (elements: Iterable<Element>, control: Element | null = null): string =>
  Array.from(elements, (element) => textOf(element.childNodes, control))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

function labelledByTargets(control: Element): Element[] {
  const root = control.getRootNode() as Partial<Pick<Document, 'getElementById'>>;
  const ids = (control.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean);
  return ids.flatMap((id) => root.getElementById?.(id) ?? []);
}

/**
 * Reads a short name for a control: the text of its `aria-labelledby` targets, else its `aria-label`, else the caption
 * of a table, else the text of its labels. It is not the whole name computation of a browser.
 *
 * @param control - The control, in a document.
 * @returns The name, or an empty text when there is none.
 * @internal
 */
export function readName(control: Element): string {
  const caption = control.localName === 'table' ? (control as HTMLTableElement).caption : null;
  return (
    joinTexts(labelledByTargets(control)) ||
    (control.getAttribute('aria-label') ?? '').replace(/\s+/g, ' ').trim() ||
    joinTexts(caption ? [caption] : []) ||
    joinTexts((control as Partial<Pick<HTMLInputElement, 'labels'>>).labels ?? [], control)
  );
}
