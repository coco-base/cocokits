/** A composition in one segment. Its methods do to the DOM what a browser does, and send the same events. */
export class Composition {
  constructor(readonly element: HTMLElement) {}

  start(): void {
    this.element.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true, data: '' }));
  }

  end(data: string): void {
    this.element.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data }));
  }

  /** Sends the event before a change; `false` when the page canceled it. */
  before(inputType: string, data: string | null, isComposing = true): boolean {
    const cancelable = inputType !== 'insertCompositionText';
    return this.element.dispatchEvent(
      new InputEvent('beforeinput', { inputType, data, isComposing, bubbles: true, cancelable }),
    );
  }

  after(inputType: string, data: string | null, isComposing = true): void {
    this.element.dispatchEvent(new InputEvent('input', { inputType, data, isComposing, bubbles: true }));
  }

  /** Writes behind the text that the segment has, in its own text node. */
  write(data: string): void {
    (this.element.firstChild as Text).appendData(data);
  }

  /** One step: the browser writes between the two events. */
  step(
    data: string,
    write = (): void => {
      this.write(data);
    },
  ): void {
    this.before('insertCompositionText', data);
    write();
    this.after('insertCompositionText', data);
  }
}
