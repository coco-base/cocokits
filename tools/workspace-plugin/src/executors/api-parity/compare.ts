import type { ApiDocJson, ApiMemberJson, ApiPartJson, ApiSlotJson } from '../api-docs-common/types';
import { angularViews, BY_DESIGN, withModelOutputs } from './angular-views';

/** What a parity run found: `failures` fail the target, `reports` are printed only. */
export interface ParityResult {
  failures: string[];
  reports: string[];
}

type Kind = 'props' | 'events' | 'slots' | 'methods';
const KINDS: readonly Kind[] = ['props', 'events', 'slots', 'methods'];
type ByFramework<T> = Map<string, T>;

/**
 * The Autocomplete members that sit on another part in another framework, by design: Angular holds the value, the text,
 * the form facts and the label function on its input directive and the panel members on `cck-autocomplete`; React holds
 * them on the root. Each id is then missing from the other framework's part: the frameworks that lack it are listed. The
 * choice event of the panel (`optionSelected`) is the `details` of `onValueChange` in React.
 */
const AUTOCOMPLETE_ON_THE_OTHER_PART: readonly (readonly [string, ReadonlySet<string>])[] = [
  ...[
    'autocomplete.value',
    'autocomplete.valueChange',
    'autocomplete.inputValue',
    'autocomplete.inputValueChange',
    'autocomplete.itemToStringValue',
    'autocomplete.form',
  ].map((id): [string, ReadonlySet<string>] => [id, new Set(['angular', 'react', 'vue'])]),
  ...[
    'autocomplete.autocomplete',
    'autocomplete.input.id',
    'autocomplete.input.dirty',
    'autocomplete.input.disabled',
    'autocomplete.input.invalid',
    'autocomplete.input.pending',
    'autocomplete.input.readOnly',
    'autocomplete.input.required',
    'autocomplete.input.submitted',
    'autocomplete.input.touched',
    'autocomplete.input.ariaDescribedBy',
  ].map((id): [string, ReadonlySet<string>] => [id, new Set(['react', 'vue'])]),
  ...[
    'autocomplete.dirty',
    'autocomplete.disabled',
    'autocomplete.invalid',
    'autocomplete.name',
    'autocomplete.readOnly',
    'autocomplete.required',
    'autocomplete.submitted',
    'autocomplete.touched',
    'autocomplete.input.aria-describedby',
  ].map((id): [string, ReadonlySet<string>] => [id, new Set(['angular'])]),
  ['autocomplete.optionSelected', new Set(['angular', 'react', 'vue'])],
  // The label function is on the root in Angular and React and on the input in Vue.
  ['autocomplete.itemToStringLabel', new Set(['angular', 'react', 'vue'])],
  // Vue switches the filter off with `ignoreFilter`, the opposite of the `filter` of Angular and React.
  ['autocomplete.filter', new Set(['vue'])],
];

/**
 * Semantic ids a framework lacks by design, for a reason that is no single member. The Angular Accordion keeps its open
 * state on each item (the `expanded` model, tagged `none`) and is always vertical, collapsible and mounted, so React and
 * Vue have the root members and the item key that Angular has no input for. Angular selects a tab by its index, so the Angular tab and its section
 * have no value, and no `forceMount` (the root keeps every panel with `preserveContent`); the Angular nav takes the panel
 * directive itself, not its id. The Angular `ng-template[cckTabContent]` slot has no counterpart in React and Vue (the
 * content is the children), and neither has the default slot Angular copies onto the indicator it renders: the React and
 * Vue indicators take no content. The Angular Select takes the labels from the
 * text of its options and matches the text of the option itself, and it has no `open` model (its methods are
 * tagged `none`), so React and Vue have `items`, `itemToStringLabel`, `open` and the item `textValue` that Angular has
 * no input for; its `ng-template[cckSelectTrigger]` is the `Select.Value` children of React and the default slot of the Vue
 * `SelectValue`. The Angular Dialog is always modal and keeps nothing mounted, and Angular gets no keep-mounted option, so the
 * `modal` switch of the Dialog and the `forceMount` of the Dialog, Popover, Tooltip and Select contents are
 * React and Vue only. The Angular Autocomplete keeps its open state in methods of its input, like the Select, so
 * `open` and its change event are React and Vue only, and so is the item `textValue`. The Slider thumb place is the
 * selector of the Angular input (`slider.thumb.index` is React and Vue only), the Angular `reset()` is the method of the
 * form control base, the React thumb `id` is the native attribute of its input, and the Angular Slider draws the track
 * and the range itself, so the default slot of its parts is the one of the root. The Angular Paginator draws its parts
 * and takes no content, so the default slot of every part is React and Vue only. The Angular Calendar takes author markup
 * only through the `ng-template` slots of its root (`calendar.header` and `calendar.cell`, as `select.trigger`), so React
 * and Vue lack those two ids. The Angular root, header, grid, grid head, grid body, head cell and cell so have no
 * `calendar.default`, while the heading, the previous and next buttons, the view trigger, its icon and the cell trigger
 * declare it. Its focus on mount is the method `focusActiveCell()`, so it has no `calendar.focusOnMount` (the id stays
 * for the playground control). The Angular Date
 * picker copies its default slot onto the field, the segments and the trigger icon that it renders, and React and Vue give
 * those parts their own content, so React and Vue have no `date-picker.default`. The trigger icon is an
 * `ng-template[cckDatePickerTriggerIcon]` slot of the Angular root, the children of the trigger-icon part in React and the
 * slot of that part in Vue, so each framework lacks `date-picker.triggerIcon` on the part where the others have it.
 * The Time picker icon has the same shape: an `ng-template[cckTimePickerTriggerIcon]` of the Angular root, and the
 * content of the trigger-icon part in React and Vue, so `time-picker.triggerIcon` is listed for the three too.
 */
const LACKING_BY_DESIGN: ReadonlyMap<string, ReadonlySet<string>> = new Map([
  ...[
    'accordion.type',
    'accordion.value',
    'accordion.valueChange',
    'accordion.collapsible',
    'accordion.disabled',
    'accordion.orientation',
    'accordion.item.value',
    'accordion.content.forceMount',
    'dialog.modal',
    'dialog.content.forceMount',
    'popover.content.forceMount',
    'tooltip.content.forceMount',
    'select.content.forceMount',
    'tabs.trigger.value',
    'tabs.panel.value',
    'tabs.panel.forceMount',
    'tab-nav.tabPanel',
    'select.items',
    'select.itemToStringLabel',
    'select.open',
    'select.option.textValue',
    'autocomplete.open',
    'autocomplete.openChange',
    'autocomplete.option.textValue',
    'time-picker.default',
    'paginator.default',
    'slider.thumb.index',
    'slider.reset',
    'calendar.default',
    'calendar.focusOnMount',
  ].map((id): [string, ReadonlySet<string>] => [id, new Set(['angular'])]),
  ...['slider.thumb.id'].map((id): [string, ReadonlySet<string>] => [id, new Set(['react'])]),
  ...['date-picker.default'].map((id): [string, ReadonlySet<string>] => [id, new Set(['react', 'vue'])]),
  ...['date-picker.triggerIcon', 'time-picker.triggerIcon'].map((id): [string, ReadonlySet<string>] => [
    id,
    new Set(['angular', 'react', 'vue']),
  ]),
  ...['slider.default'].map((id): [string, ReadonlySet<string>] => [id, new Set(['angular', 'react', 'vue'])]),
  ...['tabs.content', 'tabs.default', 'tab-nav.default', 'select.trigger', 'calendar.header', 'calendar.cell'].map(
    (id): [string, ReadonlySet<string>] => [id, new Set(['react', 'vue'])],
  ),
  ...AUTOCOMPLETE_ON_THE_OTHER_PART,
]);

/**
 * Semantic ids whose `required` and `default` are not compared, by design: React requires the Accordion `type` and Vue
 * infers it from the value (default `single`). React and Vue require the Tabs trigger `value`, but Angular tabs select
 * by position, so its `value` is optional and the existing tabs keep working.
 */
const NOT_COMPARED: ReadonlySet<string> = new Set(['accordion.type', 'tabs.trigger.value']);

/**
 * Slot scopes a framework lacks by design, by `<part id> <slot id>`. The Angular content slot of the Calendar cell trigger
 * is `<ng-content>`, which cannot pass a context; the cell template (`calendar.cell`) already gives the cell.
 */
const SCOPE_LACKING_BY_DESIGN: ReadonlyMap<string, ReadonlySet<string>> = new Map([
  ['calendar.cellTrigger calendar.default', new Set(['angular'])],
]);

/**
 * Whether the last segment of a semantic id is a native `aria-*` attribute (`tabs.list.aria-label`). Vue takes such an
 * attribute as a fall-through attribute and declares no member for it, so it does not need one.
 */
const isAriaId = (id: string): boolean => /(^|\.)aria-[a-z]+$/.test(id);

const list = (frameworks: Iterable<string>): string => [...frameworks].sort().join(', ');

function push<K, V>(map: Map<K, V[]>, key: K, value: V): void {
  const items = map.get(key);
  if (items) items.push(value);
  else map.set(key, [value]);
}

/**
 * Whether a member is the controlled `value` prop of React: without it the component is uncontrolled and `defaultValue`
 * carries the start value, so it has no default to compare.
 */
const isReactControlledValue = (framework: string, member: ApiMemberJson): boolean =>
  framework === 'react' && member.name === 'value';

/**
 * The default of a member as compared. A heading level is a number in Angular (`headingLevel` of the item, `3`) and an
 * element in React and Vue (`'h3'`): `'h3'` and `3` are the same default for the id `*.headingLevel`.
 */
const defaultOf = (id: string, member: ApiMemberJson): string | undefined =>
  id.endsWith('.headingLevel') ? member.default?.replace(/^'h([1-6])'$/, '$1') : member.default;

/** A member with the name of the part that declares it. */
interface PartMember {
  member: ApiMemberJson;
  part: string;
}

/** The members of one kind by semantic id, over all parts of one id in one framework. */
function membersById(parts: readonly ApiPartJson[], kind: Kind): Map<string, PartMember[]> {
  const result = new Map<string, PartMember[]>();
  for (const part of parts) {
    for (const member of part[kind]) {
      if (member.semanticId !== BY_DESIGN) push(result, member.semanticId, { member, part: part.name });
    }
  }
  return result;
}

/**
 * The names of the scope fields of the slot in each framework must be the same; the types are only reported. A field
 * tagged `@cckSemantic none` (`semanticId: 'none'`) exists in one framework by design and is left out, and so is a
 * framework that lacks the whole scope by design (`lacking`).
 */
function compareScopes(
  label: string,
  entries: readonly { framework: string; member: ApiMemberJson }[],
  lacking: ReadonlySet<string> | undefined,
  result: ParityResult,
): void {
  const names = entries
    .map((entry) => [
      entry.framework,
      ((entry.member as ApiSlotJson).scope ?? [])
        .filter((field) => field.semanticId !== BY_DESIGN)
        .map((field) => field.name)
        .sort()
        .join(', ') || 'none',
    ])
    .filter(([framework, fields]) => !(fields === 'none' && lacking?.has(String(framework))));
  if (new Set(names.map(([, fields]) => fields)).size > 1) {
    result.failures.push(
      `${label} scope differs: ${names.map(([framework, fields]) => `${String(framework)} ${String(fields)}`).join('; ')}`,
    );
  }
}

const FIELDS = ['required', 'default'] as const;

interface Entry {
  framework: string;
  member: ApiMemberJson;
  part: string;
}

/**
 * Compares `required` or `default` of the members with one semantic id. A default that differs by design is tagged
 * `@cckDefaultDiffers <reason>` on every member that has one: it is reported, not failed.
 */
function compareField(
  label: string,
  id: string,
  field: (typeof FIELDS)[number],
  entries: readonly Entry[],
  result: ParityResult,
): void {
  const compared =
    field === 'default' ? entries.filter((entry) => !isReactControlledValue(entry.framework, entry.member)) : entries;
  const reference = compared[0];
  if (!reference) return;
  const valueOf = (entry: Entry): string | boolean | undefined =>
    field === 'default' ? defaultOf(id, entry.member) : entry.member[field];
  const other = compared.find((entry) => valueOf(entry) !== valueOf(reference));
  if (!other) return;
  const show = (entry: Entry): string => `${entry.framework} ${entry.part} ${String(entry.member[field])}`;
  const message = `${label} ${field} differs: ${show(reference)}, ${show(other)}`;
  const byDesign = field === 'default' && compared.every((entry) => entry.member.defaultDiffers !== undefined);
  if (byDesign) result.reports.push(`${message} (by design: ${reference.member.defaultDiffers ?? ''})`);
  else result.failures.push(message);
}

function compareMembers(
  where: string,
  kind: Kind,
  perFramework: ByFramework<Map<string, PartMember[]>>,
  result: ParityResult,
): void {
  const ids = new Set([...perFramework.values()].flatMap((byId) => [...byId.keys()]));
  for (const id of [...ids].sort()) {
    const has = [...perFramework].filter(([, byId]) => byId.has(id));
    const label = `${where} ${kind} "${id}"`;
    if (id === '') result.failures.push(`${where} ${kind}: a member has no semantic id`);
    if (has.length < perFramework.size) {
      const lacking = [...perFramework.keys()].filter(
        (framework) =>
          !has.some(([name]) => name === framework) &&
          !(framework === 'vue' && isAriaId(id)) &&
          !LACKING_BY_DESIGN.get(id)?.has(framework),
      );
      if (lacking.length > 0) {
        result.failures.push(`${label} exists in ${list(has.map(([name]) => name))} only, not in ${list(lacking)}`);
      }
    }
    const entries = has.flatMap(([framework, byId]) =>
      (byId.get(id) ?? []).map(({ member, part }) => ({ framework, member, part })),
    );
    const first = entries[0];
    if (!first) continue;
    if (!NOT_COMPARED.has(id)) for (const field of FIELDS) compareField(label, id, field, entries, result);
    if (kind === 'slots') compareScopes(label, entries, SCOPE_LACKING_BY_DESIGN.get(`${where} ${id}`), result);
    const types = new Map<string, string>();
    for (const entry of entries) if (!types.has(entry.framework)) types.set(entry.framework, entry.member.type);
    if (new Set(types.values()).size > 1) {
      result.reports.push(`${label} type differs: ${[...types].map(([name, type]) => `${name} ${type}`).join('; ')}`);
    }
  }
}

function compareComponent(component: string, docs: readonly ApiDocJson[], result: ParityResult): void {
  const frameworks = new Set(docs.map((doc) => doc.framework));
  if (frameworks.size < 2) {
    result.reports.push(`${component}: only ${list(frameworks)} has an ApiDoc, nothing to compare`);
    return;
  }
  const known = new Set(docs.flatMap((doc) => doc.parts.map((part) => part.semanticId.slice(component.length + 1))));
  const otherParts = new Set(
    docs
      .filter((doc) => doc.framework !== 'angular')
      .flatMap((doc) => doc.parts.map((part) => part.semanticId.slice(component.length + 1))),
  );
  const declared = new Set(
    docs
      .filter((doc) => doc.framework !== 'angular')
      .flatMap((doc) => doc.parts.flatMap((part) => part.props.map((prop) => prop.semanticId))),
  );
  const onPart = new Set(
    docs
      .filter((doc) => doc.framework !== 'angular')
      .flatMap((doc) =>
        doc.parts.flatMap((part) =>
          [...part.props, ...part.events, ...part.slots, ...part.methods].map(
            (member) => `${part.semanticId}|${member.semanticId}`,
          ),
        ),
      ),
  );
  const partsOf: ByFramework<Map<string, ApiPartJson[]>> = new Map();
  for (const doc of docs) {
    const byId = partsOf.get(doc.framework) ?? new Map<string, ApiPartJson[]>();
    const views: [string, ApiPartJson][] =
      doc.framework === 'angular'
        ? angularViews(component, withModelOutputs(doc), known, otherParts, declared, onPart)
        : doc.parts.map((part) => [part.semanticId, part]);
    for (const [id, part] of views) push(byId, id, part);
    partsOf.set(doc.framework, byId);
  }
  const partIds = new Set([...partsOf.values()].flatMap((byId) => [...byId.keys()]));
  for (const id of [...partIds].sort()) {
    const where = id;
    const has = [...partsOf].filter(([, byId]) => byId.has(id)).map(([framework]) => framework);
    // A part tagged `@cckSemantic none` exists in some frameworks only by design; its members are compared among those.
    const frameworkOnly = [...partsOf.values()].every((byId) => (byId.get(id) ?? []).every((p) => p.frameworkOnly));
    if (has.length < frameworks.size && !frameworkOnly) {
      result.failures.push(`${where}: the part exists in ${list(has)} only`);
      continue;
    }
    const parts: ByFramework<ApiPartJson[]> = new Map(
      [...partsOf].filter(([, byId]) => byId.has(id)).map(([f, byId]) => [f, byId.get(id) ?? []]),
    );
    for (const kind of KINDS) {
      compareMembers(where, kind, new Map([...parts].map(([f, p]) => [f, membersById(p, kind)])), result);
    }
  }
}

/**
 * Compares the `ApiDoc` files of one or more components across frameworks, by semantic id. A part or a member that exists
 * in one framework only, and a `required` or `default` difference, fail; a type difference is only reported.
 */
export function compareApiDocs(docs: readonly ApiDocJson[]): ParityResult {
  const result: ParityResult = { failures: [], reports: [] };
  const byComponent = new Map<string, ApiDocJson[]>();
  for (const doc of docs) push(byComponent, doc.component, doc);
  for (const component of [...byComponent.keys()].sort()) {
    compareComponent(component, byComponent.get(component) ?? [], result);
  }
  return result;
}
