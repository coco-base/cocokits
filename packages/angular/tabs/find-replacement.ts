import { replaceRemovedTab } from '@cocokits/machines/tabs';
import type { CckTabRegistration } from './tabs-types';

/** The selected tab and the tabs around it, as they were while it was there. */
export interface HeldTab {
  readonly tab: CckTabRegistration;
  readonly tabs: readonly CckTabRegistration[];
}

const nameOf = (tab: CckTabRegistration): string | undefined => tab.value() ?? tab.label();

/** The same tab in the list now. A list that is loaded again makes every `cck-tab` again, so a new one can stand for it. */
function findAgain(
  old: CckTabRegistration,
  before: readonly CckTabRegistration[],
  tabs: readonly CckTabRegistration[],
): CckTabRegistration | undefined {
  if (tabs.includes(old)) return old;
  const name = nameOf(old);
  const added = tabs.filter((tab) => !before.includes(tab));
  if (name !== undefined) return added.find((tab) => nameOf(tab) === name);
  // Without a name only the position is known, and it says nothing while an old tab is still there.
  return added.length === tabs.length ? tabs[before.indexOf(old)] : undefined;
}

/**
 * Finds the tab to select when the selected one is gone.
 *
 * @param held - The tab that was selected and the tabs around it, or `undefined` when none was selected yet.
 * @param tabs - The tabs now, in document order.
 * @returns The tab and whether it is another one, which must be reported; `undefined` when no tab can be selected.
 * @internal
 */
export function findReplacement(
  held: HeldTab | undefined,
  tabs: readonly CckTabRegistration[],
): { readonly tab: CckTabRegistration; readonly isOther: boolean } | undefined {
  const before = held?.tabs ?? [];
  const same = held && findAgain(held.tab, before, tabs);
  if (same) return { tab: same, isOther: false };
  const tab = replaceRemovedTab(
    before.map((old) => findAgain(old, before, tabs) ?? old),
    tabs,
    held?.tab,
    (candidate) => candidate?.disabled() === false,
  );
  return tab && { tab, isOther: held !== undefined };
}
