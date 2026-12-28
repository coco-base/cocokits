type Content = string | readonly ChildNode[];

/** What a framework wants in an element that the browser writes in too. @internal */
export interface WrittenContent {
  /** Call it when the browser is about to write: a change since the last call came from the framework. */
  beforeWrite(): void;
  /** Call it when the browser wrote: a change since the last call came from the browser. */
  afterWrite(): void;
  /** Takes out what the browser wrote: the framework has its own nodes again, with the text it wants now. */
  putBack(): void;
}

const read = (node: Node): Content => node.nodeValue ?? [...node.childNodes];

const isSame = (a: Content | undefined, b: Content): boolean =>
  a === b || (Array.isArray(a) && a.length === b.length && a.every((node, index) => node === b[index]));

/**
 * Remembers the nodes and the texts of an element, and tells the changes of the browser from those of a framework.
 *
 * @remarks
 * A framework may write in a node of the browser and not in its own one. The text it wants comes then from `text`.
 *
 * @param element - The element that the browser writes in.
 * @param text - The text that the element shows now. A node that a framework gave this text follows it.
 * @returns The memory, from the content of this moment.
 * @internal
 */
export function trackWrittenContent(element: Element, text: () => string): WrittenContent {
  const wanted = new Map<Node, Content>();
  // The nodes that show the text itself, and not something that an app made of it.
  const following = new Set<Node>();
  const foreign = new Set<Node>();
  let seen = new Map<Node, Content>();
  let isWriting = false;

  // A framework may still write in a node that the browser took out, so these nodes are looked at too.
  const look = (): Map<Node, Content> => {
    const found = new Map<Node, Content>();
    const visit = (node: Node): void => {
      if (found.has(node)) return;
      const content = read(node);
      found.set(node, content);
      if (typeof content !== 'string') content.forEach(visit);
    };
    visit(element);
    for (const node of wanted.keys()) visit(node);
    return found;
  };

  const keepChanges = (): void => {
    const found = look();
    for (const [node, content] of found) {
      if (foreign.has(node) || isSame(seen.get(node), content)) continue;
      if (content !== '' && content === text()) following.add(node);
      else following.delete(node);
      wanted.set(node, typeof content === 'string' ? content : content.filter((child) => !foreign.has(child)));
    }
    seen = found;
  };

  const afterWrite = (): void => {
    const found = look();
    for (const node of found.keys()) if (!seen.has(node)) foreign.add(node);
    seen = found;
    isWriting = false;
  };

  const write = (node: Node): void => {
    const content = wanted.get(node);
    if (content === undefined) return;
    if (typeof content === 'string') {
      const data = following.has(node) ? text() : content;
      if (node.nodeValue !== data) node.nodeValue = data;
      return;
    }
    if (!isSame(content, read(node))) (node as Element).replaceChildren(...content);
    content.forEach(write);
  };

  keepChanges();
  return {
    beforeWrite() {
      keepChanges();
      isWriting = true;
    },
    afterWrite,
    putBack() {
      // Firefox ends a composition between its write and the `input` event.
      if (isWriting) afterWrite();
      else keepChanges();
      write(element);
      seen = look();
    },
  };
}
