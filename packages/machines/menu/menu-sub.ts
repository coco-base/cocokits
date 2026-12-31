import { focusedElement } from '@cocokits/cdk/focus';
import type { Direction } from '@cocokits/shared';
import { containsDeep, dataAttr } from '@cocokits/utils';
import { menuIds } from './menu-ids';
import { createMenuSubTriggerKeyDown, resolveMenuActiveKey } from './menu-keyboard';
import { menuAnatomy } from './menu.anatomy';
import type { MenuEvent, MenuItemEntry, MenuState } from './menu.types';
import type {
  MenuSubPlacement,
  MenuSubState,
  MenuSubTransition,
  MenuSubTransitionState,
  MenuSubTriggerProps,
} from './menu-sub.types';

/** The wait in milliseconds before a pointer on the sub-trigger opens the submenu, so a pointer that only passes does not. */
export const MENU_SUB_OPEN_DELAY_MS = 100;

/**
 * Derives the ids of a submenu.
 *
 * @param id - The id of the submenu, from the adapter.
 * @param triggerId - The id the sub-trigger renders, when the author sets one.
 * @returns The sub-trigger and sub-content ids.
 */
export function menuSubIds(id: string, triggerId?: string): { readonly trigger: string; readonly content: string } {
  const ids = menuIds(id);
  return { trigger: triggerId ?? ids.trigger, content: ids.content };
}

/**
 * Where the sub-content goes: its top-start corner at the bottom-end corner of the sub-trigger, then the menu gap
 * (`--side-offset`). With no room there it flips to the opposite side of the sub-trigger, then above it, before
 * any shift: the content never slides over the menu it opens from.
 *
 * @param anchorWidth - The width of the sub-trigger in px.
 * @param dir - The text direction: the submenu opens to the right in ltr and to the left in rtl.
 * @returns The side, the alignment, the offset along the edge and the fallback sides.
 */
export function getMenuSubPlacement(anchorWidth: number, dir: Direction): MenuSubPlacement {
  return {
    side: 'bottom',
    align: 'start',
    alignOffset: anchorWidth,
    fallbackSides: [dir === 'rtl' ? 'right' : 'left', 'top'],
    prioritizePosition: true,
  };
}

/** Whether the element is in the content or in a submenu opened from it, found through its sub-trigger. */
function holds(content: Element, element: Element): boolean {
  if (containsDeep(content, element)) return true;
  // The submenu renders next to the menu, and the document does not find an id in a shadow root.
  const root = content.getRootNode() as Partial<Document>;
  const subTriggers = content.querySelectorAll(`.${menuAnatomy.classes.subTrigger}[aria-controls]`);
  return [...subTriggers].some((subTrigger) => {
    const sub = root.getElementById?.(subTrigger.getAttribute('aria-controls') ?? '');
    return sub != null && holds(sub, element);
  });
}

/**
 * What the focus return of a menu takes as its content: the focused element when the content or a submenu opened
 * from it holds it, else the content. A submenu that plays its exit animation is still in the document with the item
 * a click focused, and that focus still belongs to the menu, so it returns to the trigger. A submenu is found through
 * the `aria-controls` of its sub-trigger. Call it after mount.
 *
 * @param content - The content of the menu, or `null` when it is not rendered.
 * @returns The element focus counts as inside of.
 */
export function resolveMenuFocusContent(content: Element | null): Element | null {
  if (!content) return null;
  const active = focusedElement(content.ownerDocument, [content]);
  return active && holds(content, active) ? active : content;
}

const canOpen = (state: MenuSubTransitionState): boolean => !state.open && state.disabled !== true;

/** Escape returns focus to the sub-trigger; an outside press leaves it where it went. */
function dismissed(reason: 'escape' | 'outside-press'): MenuSubTransition {
  return reason === 'escape'
    ? { open: false, reason: 'escape', focus: 'trigger' }
    : { open: false, reason: 'outside-press' };
}

/**
 * Decides the open change of a submenu an event asks for. Pure.
 *
 * - A click or a key (ArrowRight, Enter, Space) on the sub-trigger opens it; a key focuses an item.
 * - The pointer on the sub-trigger opens it after a wait; the pointer moving to another item of the parent
 *   closes it.
 * - ArrowLeft in it and Escape close it and return focus to the sub-trigger; an outside press closes it.
 * - A disabled sub-trigger never opens.
 *
 * @param state - The submenu state, with whether its sub-trigger is disabled.
 * @param event - The event a handler or the layer stack sent.
 * @returns The requested state and its reason, or `null` when nothing would change (also for events that are
 * not about a submenu).
 */
export function transitionMenuSub(state: MenuSubTransitionState, event: MenuEvent): MenuSubTransition | null {
  switch (event.type) {
    case 'SUB.TRIGGER.CLICK':
      return canOpen(state) ? { open: true, reason: 'trigger' } : null;
    case 'SUB.TRIGGER.OPEN':
      return canOpen(state) ? { open: true, reason: 'key', initial: event.initial } : null;
    case 'SUB.TRIGGER.POINTER_MOVE':
      return canOpen(state) ? { open: true, reason: 'pointer', delay: MENU_SUB_OPEN_DELAY_MS } : null;
    case 'SUB.PARENT.POINTER_MOVE':
      return state.open ? { open: false, reason: 'pointer' } : null;
    case 'SUB.CLOSE':
      return state.open ? { open: false, reason: 'key', focus: 'trigger' } : null;
    case 'SUB.DISMISS':
      return state.open ? dismissed(event.reason) : null;
    default:
      return null;
  }
}

/**
 * Computes the props of a sub-trigger: an item of the parent menu that opens a submenu. Pure. A press on it never
 * runs it like an item; it only opens the submenu.
 *
 * @param parent - The state of the menu the sub-trigger is an item of.
 * @param entry - The sub-trigger's entry in the parent's items.
 * @param sub - The submenu state.
 * @param send - Receives the events of the handlers: `SUB.*` for `transitionMenuSub`, `ITEM.FOCUS` for the parent.
 * @returns The sub-trigger props.
 */
export function getMenuSubTriggerProps(
  parent: MenuState,
  entry: MenuItemEntry,
  sub: MenuSubState,
  send: (event: MenuEvent) => void,
): MenuSubTriggerProps {
  const ids = menuSubIds(sub.id, sub.triggerId);
  const disabled = entry.disabled === true;
  return {
    class: menuAnatomy.classes.subTrigger,
    id: ids.trigger,
    role: 'menuitem',
    tabIndex: entry.key === resolveMenuActiveKey(parent) ? 0 : -1,
    'aria-haspopup': 'menu',
    'aria-expanded': sub.open ? 'true' : 'false',
    'aria-controls': (sub.mounted ?? sub.open) ? ids.content : undefined,
    'aria-disabled': disabled ? 'true' : undefined,
    'data-state': sub.open ? 'open' : 'closed',
    'data-disabled': dataAttr(disabled),
    'data-highlighted': dataAttr(parent.open && entry.key === resolveMenuActiveKey(parent)),
    onClick: (event) => {
      if (!event.defaultPrevented) send({ type: 'SUB.TRIGGER.CLICK', event });
    },
    onPointerMove: (event) => {
      send({ type: 'SUB.TRIGGER.POINTER_MOVE', event });
    },
    onFocus: () => {
      send({ type: 'ITEM.FOCUS', key: entry.key });
    },
    onKeyDown: createMenuSubTriggerKeyDown(parent, entry, send),
  };
}
