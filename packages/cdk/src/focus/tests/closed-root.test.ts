// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { captureFocusReturn, deepActiveElement, focusedElement, moveFocusInFrame } from '../index';

afterEach(() => {
  vi.restoreAllMocks();
  document.body.innerHTML = '';
});

type Modes = readonly ShadowRootMode[];
const PLACES: Modes[] = [[], ['open'], ['closed'], ['open', 'closed'], ['closed', 'open'], ['closed', 'closed']];
const CLOSED: Modes[] = [['closed'], ['open', 'closed'], ['closed', 'closed']];

/** An app in the page, or in roots in each other. */
function place(modes: Modes): HTMLElement {
  let app = document.body.appendChild(document.createElement('div'));
  for (const mode of modes) app = app.attachShadow({ mode }).appendChild(document.createElement('div'));
  return app;
}
const button = (parent: HTMLElement): HTMLButtonElement => parent.appendChild(document.createElement('button'));
const activeIn = (app: HTMLElement): Element | null => (app.getRootNode() as Document | ShadowRoot).activeElement;

describe.each(PLACES.map((modes) => ({ modes, name: modes.join(' > ') || 'page' })))('in $name', ({ modes }) => {
  it('focusedElement finds the element from a known one next to it', () => {
    const app = place(modes);
    const [known, focused] = [button(app), button(app)];
    focused.focus();
    expect(focusedElement(document, [null, known])).toBe(focused);
  });

  it('returns the focus from the content to the trigger', () => {
    const app = place(modes);
    const [trigger, content] = [button(app), app.appendChild(document.createElement('div'))];
    const back = captureFocusReturn({ getTrigger: () => trigger, getContent: () => content });
    button(content).focus();
    back.restore();
    expect(activeIn(app)).toBe(trigger);
  });

  it('returns the focus when the content has left the document', () => {
    const app = place(modes);
    const [trigger, content] = [button(app), app.appendChild(document.createElement('div'))];
    const back = captureFocusReturn({ getTrigger: () => trigger, getContent: () => content });
    button(content).focus();
    content.remove();
    back.restore();
    expect(activeIn(app)).toBe(trigger);
  });

  it('leaves the focus on another element that the user went to', () => {
    const app = place(modes);
    const [trigger, content] = [button(app), app.appendChild(document.createElement('div'))];
    const back = captureFocusReturn({ getTrigger: () => trigger, getContent: () => content });
    const other = button(app);
    other.focus();
    back.restore();
    expect(activeIn(app)).toBe(other);
  });

  it('returns the focus to the opener', () => {
    const app = place(modes);
    const [trigger, opener, content] = [button(app), button(app), app.appendChild(document.createElement('div'))];
    opener.focus();
    const back = captureFocusReturn({ getTrigger: () => trigger, getContent: () => content, restoreTo: 'opener' });
    button(content).focus();
    back.restore();
    expect(activeIn(app)).toBe(opener);
  });

  it('returns the focus to the opener of an overlay without a trigger', () => {
    const app = place(modes);
    const opener = button(app);
    opener.focus();
    const back = captureFocusReturn({
      getTrigger: () => null,
      near: app,
      document,
      restoreTo: 'opener',
    });
    opener.blur();
    back.restore();
    expect(activeIn(app)).toBe(opener);
  });

  it('goes to the target of an earlier overlay when its own takes no focus', () => {
    const app = place(modes);
    const first = button(app);
    const early = captureFocusReturn({ getTrigger: () => first });
    const own = button(app);
    const content = app.appendChild(document.createElement('div'));
    const late = captureFocusReturn({ getTrigger: () => own, getContent: () => content });
    early.restore();
    button(content).focus();
    own.disabled = true;
    late.restore();
    expect(activeIn(app)).toBe(first);
  });

  it('takes the focus off the content when no target is left', () => {
    const app = place(modes);
    const trigger = button(app);
    const content = app.appendChild(document.createElement('div'));
    const back = captureFocusReturn({ getTrigger: () => trigger, getContent: () => content });
    trigger.remove();
    button(content).focus();
    back.restore();
    expect(document.activeElement).toBe(document.body);
  });

  it('drops a move that waits in a frame when the user focused an element', async () => {
    const app = place(modes);
    const [target, other, before] = [button(app), button(app), button(app)];
    before.focus();
    // The user is in the page around the frame.
    vi.spyOn(window, 'parent', 'get').mockReturnValue({ document: null } as unknown as Window);
    const hasFocus = vi.spyOn(document, 'hasFocus').mockReturnValue(false);
    moveFocusInFrame(target);
    expect(activeIn(app)).toBe(before);
    hasFocus.mockReturnValue(true);
    other.focus();
    window.dispatchEvent(new Event('focus'));
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(activeIn(app)).toBe(other);
  });
});

it.each(CLOSED.map((modes) => ({ modes })))('deepActiveElement stops at the closed host: $modes', ({ modes }) => {
  const app = place(modes);
  const element = button(app);
  element.focus();
  expect(deepActiveElement(document)).not.toBe(element);
  // Elements that are not in the document say nothing.
  expect(focusedElement(document, [document.createElement('div')])).toBe(deepActiveElement(document));
});

/** A link has a `host` of its own, the one of its address. */
describe('a link that has left the document', () => {
  const link = (): HTMLAnchorElement => {
    const element = document.body.appendChild(document.createElement('a'));
    element.href = '/x';
    return element;
  };

  it.each(['trigger', 'opener'])('as the %s does not break the focus return', (role) => {
    const [gone, content] = [link(), document.body.appendChild(document.createElement('div'))];
    const inside = button(content);
    gone.focus();
    const back = captureFocusReturn({
      getTrigger: () => (role === 'trigger' ? gone : null),
      getContent: () => content,
    });
    inside.focus();
    gone.remove();
    expect(() => {
      back.restore();
    }).not.toThrow();
  });

  it('is no shadow root to look into', () => {
    const [gone, focused] = [link(), button(document.body)];
    gone.remove();
    focused.focus();
    expect(focusedElement(document, [gone])).toBe(focused);
  });
});
