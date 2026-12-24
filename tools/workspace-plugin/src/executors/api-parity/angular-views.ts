import type { ApiDocJson, ApiMemberJson, ApiPartJson, ApiSlotJson } from '../api-docs-common/types';

/** The semantic id of a member that exists in one framework by design (`@cckSemantic none`). */
export const BY_DESIGN = 'none';

/**
 * The anatomy part a member belongs to: the part id in its semantic id (`tabs.trigger.disabled`), else the part it sits
 * on. A member stays with the part it sits on when the other frameworks declare its id on that part too (the item kinds
 * of a Menu share the ids `menu.item.*` and each kind lists them).
 */
function ownerOf(
  component: string,
  member: ApiMemberJson,
  own: string,
  known: ReadonlySet<string>,
  declared: ReadonlySet<string>,
): string {
  const [head, name] = member.semanticId.slice(component.length + 1).split('.', 2);
  if (declared.has(`${own}|${member.semanticId}`)) return own;
  return member.semanticId.startsWith(`${component}.`) && name !== undefined && head !== undefined && known.has(head)
    ? `${component}.${head}`
    : own;
}

/**
 * The parts an Angular part stands for, one per semantic id: its own, the parts it renders (`renders`) and the part its
 * section stands for (`section`). A member goes to the part its semantic id names (`tabs.list.aria-label` on `CckTabs`
 * belongs to the list; `tabs.trigger.disabled` on `CckTab` belongs to the trigger), so the React and Vue parts are
 * compared with the Angular members that reach them. Three members reach more than the part they sit on:
 *
 * - the slot a section feeds (`CckTab`: `header`) belongs to the part the section stands for, the trigger;
 * - the `value` of a section is the key of both of its halves, so the trigger has it as well (`tabs.trigger.value`),
 *   when the other frameworks declare it on their trigger;
 * - the default slot of a part that renders others is also the default slot of each of them (`tabs.default` of
 *   `CckTabs` is the content of the list).
 */
export function angularViews(
  component: string,
  doc: ApiDocJson,
  known: ReadonlySet<string>,
  others: ReadonlySet<string>,
  declared: ReadonlySet<string>,
  onPart: ReadonlySet<string>,
): [string, ApiPartJson][] {
  const partIds = (part: ApiPartJson): string[] => {
    const rendered = (part.renders ?? []).filter((id) => others.has(id)).map((id) => `${component}.${id}`);
    const sectionId = part.section === undefined ? undefined : `${component}.${part.section.partName}`;
    return [...new Set([part.semanticId, ...rendered, ...(sectionId === undefined ? [] : [sectionId])])];
  };
  const views = doc.parts.flatMap((part) => {
    // A part an Angular directive renders is a part of the component only where React and Vue have it too: the anatomy
    // parts a Radio lists for its own markup are no parts of the API.
    const rendered = (part.renders ?? []).filter((id) => others.has(id)).map((id) => `${component}.${id}`);
    const sectionId = part.section === undefined ? undefined : `${component}.${part.section.partName}`;
    const ids = [part.semanticId, ...rendered];
    if (sectionId !== undefined) ids.push(sectionId);
    return [...new Set(ids)].map((id): [string, ApiPartJson] => {
      const pick = (members: ApiMemberJson[]): ApiMemberJson[] =>
        members.filter((member) => ownerOf(component, member, part.semanticId, known, onPart) === id);
      const pickSlots = (slots: ApiSlotJson[]): ApiSlotJson[] =>
        slots.filter((slot) => {
          if (slot.name === part.section?.slotName) return id === sectionId;
          return (
            ownerOf(component, slot, part.semanticId, known, onPart) === id ||
            (slot.name === 'default' && rendered.includes(id))
          );
        });
      const keyOfSection = (): ApiMemberJson[] =>
        // The section `value` reaches the trigger only where the other frameworks declare it on their trigger part.
        id === sectionId && id !== part.semanticId && declared.has(`${id}.value`)
          ? part.props.filter((prop) => prop.name === 'value').map((prop) => ({ ...prop, semanticId: `${id}.value` }))
          : [];
      return [
        id,
        {
          ...part,
          semanticId: id,
          props: [...pick(part.props), ...keyOfSection()],
          events: pick(part.events),
          slots: pickSlots(part.slots),
          methods: pick(part.methods),
        },
      ];
    });
  });
  return [...views, ...membersOfOtherParts(component, doc, known, new Set(views.map(([id]) => id)), partIds, onPart)];
}

/**
 * A member whose semantic id names a part other than the ones its class stands for, and that the Angular doc has as a
 * part of its own, belongs to that part: the `message` input of the root `CckTooltip` is `tooltip.content.aria-label`,
 * the label of the content part `CckTooltipContent`. One view per such part carries the members that reach it.
 */
function membersOfOtherParts(
  component: string,
  doc: ApiDocJson,
  known: ReadonlySet<string>,
  viewIds: ReadonlySet<string>,
  partIds: (part: ApiPartJson) => string[],
  onPart: ReadonlySet<string>,
): [string, ApiPartJson][] {
  const extra = new Map<string, ApiPartJson>();
  for (const part of doc.parts) {
    const own = partIds(part);
    for (const kind of ['props', 'events', 'methods'] as const) {
      for (const member of part[kind]) {
        const owner = ownerOf(component, member, part.semanticId, known, onPart);
        if (own.includes(owner) || !viewIds.has(owner)) continue;
        const view = extra.get(owner) ?? { ...part, semanticId: owner, props: [], events: [], slots: [], methods: [] };
        view[kind].push(member);
        extra.set(owner, view);
      }
    }
  }
  return [...extra];
}

/**
 * An Angular `model()` is also an output, `<name>Change`, which emits the new value. It is the change event of the model
 * (React `onOpenChange`, Vue `update:open`), so a part whose binding has no event with the id `<model>Change` has it
 * through the model output (a model tagged `@cckSemantic none` has none). A part that lists its own event for the id (`valueChangeDetails`) keeps that one.
 */
export function withModelOutputs(doc: ApiDocJson): ApiDocJson {
  return {
    ...doc,
    parts: doc.parts.map((part) => {
      const outputs = (part.bindings ?? []).flatMap((binding): ApiMemberJson[] => {
        // A model that exists in one framework by design (`@cckSemantic none`) has no event to share.
        if (binding.semanticId === BY_DESIGN) return [];
        const semanticId = `${binding.semanticId}Change`;
        const model = part.props.find((prop) => prop.semanticId === binding.semanticId);
        const listed = part.events.some((event) => event.semanticId === semanticId);
        return listed || model === undefined
          ? []
          : [
              {
                name: `${binding.value}Change`,
                semanticId,
                type: model.type,
                required: false,
                description: model.description,
              },
            ];
      });
      return outputs.length === 0 ? part : { ...part, events: [...part.events, ...outputs] };
    }),
  };
}
