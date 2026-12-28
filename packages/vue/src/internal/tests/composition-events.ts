/** The text node of a segment that has the text, also inside an own element of the app. */
export function textNode(element: Element): Text {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) if (walker.currentNode.nodeValue) return walker.currentNode as Text;
  throw new Error('The segment has no text.');
}

export const composition = (element: Element, type: string, data: string): void => {
  element.dispatchEvent(new CompositionEvent(type, { bubbles: true, data }));
};
/** Sends the event before a change and answers whether the browser may write. */
export const before = (element: Element, inputType: string, data: string | null, isComposing = false): boolean =>
  element.dispatchEvent(
    new InputEvent('beforeinput', {
      inputType,
      data,
      isComposing,
      bubbles: true,
      // A page cannot cancel the text of a composition.
      cancelable: inputType !== 'insertCompositionText',
    }),
  );
export const after = (element: Element, inputType: string, data: string | null, isComposing = false): void => {
  element.dispatchEvent(new InputEvent('input', { inputType, data, isComposing, bubbles: true }));
};

/** What the browser writes: the composed text goes behind the text of the segment. */
export const writeBehind = (element: Element, data: string): (() => void) => {
  const node = textNode(element);
  const old = node.data;
  return () => {
    node.data = old + data;
  };
};

/** Starts a composition, as Chromium does it: the browser writes between `beforeinput` and `input`. */
export function compose(element: Element, data: string, write = writeBehind(element, data)): void {
  composition(element, 'compositionstart', '');
  before(element, 'insertCompositionText', data, true);
  write();
  after(element, 'insertCompositionText', data, true);
}
export const commit = (element: Element, data: string): void => {
  composition(element, 'compositionend', data);
};
