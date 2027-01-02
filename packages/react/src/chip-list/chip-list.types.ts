import type { ComponentPropsWithRef, FocusEvent, HTMLAttributes, ReactNode, Ref, RefCallback } from 'react';
import type { ChipListChangeReason, ChipListEntry, ChipListItem, ChipListValue } from '@cocokits/machines/chip-list';
import type { ChangeDetails } from '@cocokits/shared';
import type { RenderProp } from '../internal/render-element';

export type { ChipListChangeReason, ChipListEntry, ChipListItem, ChipListValue };

/** What `onValueChange` receives besides the list: the `reason` and the `event` behind the change. */
export type ChipListChangeDetails = ChangeDetails<ChipListChangeReason>;

/**
 * The root props that the function form of `render` receives: the native props merged with the props of the list.
 * Pass all of them, `children` and `ref` included, to one element.
 */
export interface ChipListRenderProps extends Omit<HTMLAttributes<HTMLElement>, 'color'> {
  /** Any `data-*` attribute: the facts of the list and the theme options. */
  readonly [attribute: `data-${string}`]: string | undefined;
  /** The merged ref: the `ref` of the list, the `ref` of the rendered element and the `ref` of the list itself. */
  readonly ref: RefCallback<HTMLElement>;
}

/** The element that `ref` reaches, with the two methods of the ChipList: `focus()` and `reset()`. */
export interface ChipListElement extends HTMLElement {
  /**
   * Moves the focus to the text box of the list, or to the root of a full list.
   *
   * @example
   * ref.current?.focus();
   * @cckSemantic chip-list.focus
   */
  focus(options?: FocusOptions): void;
  /**
   * Clears the touched, dirty and submitted facts of the list. The values and the text do not change, and
   * `onValueChange` is not called.
   *
   * @example
   * ref.current?.reset();
   * @cckSemantic chip-list.reset
   */
  reset(): void;
}

/**
 * Props of the {@link ChipList}, over the entries of type `T` (default `string`). Native `div` props pass through to the root, and `ref` reaches it. `id`,
 * `aria-label`, `aria-labelledby`, `aria-describedby` and `placeholder` go to the text box.
 */
export interface ChipListProps<T extends ChipListEntry = string> extends Omit<
  ComponentPropsWithRef<'div'>,
  'ref' | 'color' | 'defaultValue' | 'id' | 'hidden' | 'aria-label' | 'aria-labelledby' | 'aria-describedby'
> {
  /**
   * The ref of the list. It reaches the root element, with the methods `focus()` and `reset()` added. When not
   * set, the list gives its element to nobody.
   *
   * @cckSemantic none
   * @cckParity A native attribute of the element.
   */
  readonly ref?: Ref<ChipListElement> | Ref<HTMLDivElement> | undefined;
  /**
   * The chips you write yourself, one `Chip` per value, in the order of the value. The content of the list is chips
   * only. When not set, the list draws one chip per value itself.
   *
   * @remarks
   * The nth chip is the chip of the nth value, so loop over the value you bind and write one `Chip` per entry. Give
   * each chip `removable` to show its remove button. Written chips need `value` and `onValueChange`: a list with
   * `defaultValue` and written chips warns in development when their numbers differ. The list removes the value
   * at the position of a chip whose remove button is activated, and flips `selected` of a selectable entry.
   *
   * @example
   * <ChipList aria-label="Tags" value={tags} onValueChange={setTags}>
   *   {tags.map((tag) => (
   *     <Chip key={tag} removable>{tag}</Chip>
   *   ))}
   * </ChipList>
   * @cckSemantic chip-list.default
   */
  readonly children?: ReactNode;
  /**
   * The entries of the list, in the order they were added: a string, or a {@link ChipListItem} with options. An
   * item with `selected` set is a selectable chip. Setting `value` makes the list controlled.
   *
   * When not set, the list keeps its own entries, which start as `defaultValue`.
   *
   * @remarks
   * If you do not update it after `onValueChange`, the old entries stay.
   *
   * @cckSemantic chip-list.value
   * @defaultValue []
   */
  readonly value?: ChipListValue<T> | undefined;
  /**
   * The start values of a list that you do not control with `value`. A form reset restores them.
   *
   * @defaultValue []
   *
   * @cckSemantic none
   * @cckParity The uncontrolled start value.
   */
  readonly defaultValue?: ChipListValue<T> | undefined;
  /**
   * Called after the user adds or removes a value, toggles a selectable chip, and after a form reset that changes the list. It receives the new list and a details
   * object with the `reason` and the `event`. It is never called when you change `value` yourself, and not when
   * the user adds a text that is empty or already in the list.
   *
   * @remarks
   * With `addOnBlur`, a list that you disable while the user types adds the text, and this is called right after
   * the disable.
   *
   * @example
   * const [tags, setTags] = useState<readonly string[]>([]);
   * <ChipList aria-label="Tags" value={tags} onValueChange={(next) => setTags(next)} />
   *
   * @cckSemantic chip-list.valueChange
   * @cckParity The change callback of this component.
   */
  readonly onValueChange?: ((value: ChipListValue<T>, details: ChipListChangeDetails) => void) | undefined;
  /**
   * The name of the form entries. With a `name`, `FormData` has one entry per chip. When not set, the form does not
   * send the list.
   *
   * @remarks
   * The list adds one hidden input per value under this name. The text box has no name.
   *
   * @defaultValue ''
   */
  readonly name?: string | undefined;
  /**
   * The id of the form that owns the hidden inputs and the text box, so reset and submit follow that form. When not
   * set, the nearest form around the list owns them.
   */
  readonly form?: string | undefined;
  /**
   * Whether text that is still in the text box becomes a chip when focus leaves the text box. When not set, the
   * config decides, else `false`.
   *
   * @defaultValue false
   */
  readonly addOnBlur?: boolean | undefined;
  /**
   * The text that, typed in the text box, adds the text before it as a chip: a string such as `','`, or a
   * `RegExp`. Only typing splits; pasted, dropped and undone text is never split, and Enter adds as before. When not
   * set, the config decides, else only Enter adds.
   *
   * @example
   * <ChipList aria-label="Tags" delimiter="," />
   * @cckSemantic chip-list.delimiter
   * @defaultValue not set
   */
  readonly delimiter?: string | RegExp | undefined;
  /**
   * Whether text pasted into the text box becomes chips, split by `delimiter` (no delimiter: one chip). Every piece
   * goes through the add rule, and the list reports one change. When not set, the config decides, else a paste is
   * the browser's own.
   *
   * @defaultValue false
   */
  readonly addOnPaste?: boolean | undefined;
  /**
   * The largest number of values the user can add. A full list has no text box, and the list
   * itself holds the focus then. When not set, the config decides, else there is no limit.
   *
   * @remarks
   * Removing a chip brings the text box back, with the text it had. Backspace on a full list moves the focus to the
   * last chip. A value you set from code above `max` is shown as it is.
   *
   * @cckSemantic chip-list.max
   * @defaultValue not set
   */
  readonly max?: number | undefined;
  /**
   * The hint that shows in the text box while it is empty. When not set, the text box shows no hint.
   *
   * @defaultValue ''
   */
  readonly placeholder?: string | undefined;
  /**
   * The `id` of the text box. Inside a `FormField`, an `id` you write wins, and the `Label` follows it. When not
   * set, the text box inside a `FormField` gets `<fieldId>-control`.
   *
   * @cckSemantic chip-list.id
   */
  readonly id?: string | undefined;
  /**
   * Names the text box when no `Label` does. Outside a `FormField`, give the text box a name with this prop or
   * with `aria-labelledby`. When not set, only `aria-labelledby` or the `Label` of the field names it.
   *
   * @cckSemantic chip-list.ariaLabel
   */
  readonly 'aria-label'?: string | undefined;
  /**
   * The id of the element that names the text box. When not set, only `aria-label` or the `Label` of the field
   * names it.
   *
   * @cckSemantic chip-list.ariaLabelledBy
   */
  readonly 'aria-labelledby'?: string | undefined;
  /**
   * The ids of the elements that describe the text box. Inside a `FormField`, the ids of its hints and then of its
   * errors follow them. When not set, only the field describes the text box.
   *
   * @cckSemantic chip-list.ariaDescribedBy
   */
  readonly 'aria-describedby'?: string | undefined;
  /**
   * Whether the list is disabled. The text box is natively disabled, the chips show no remove button, and
   * nothing is added or removed. A disabled `fieldset` around it, or a disabled `FormField`, also disables it.
   *
   * @defaultValue false
   */
  readonly disabled?: boolean | undefined;
  /**
   * Whether the list is read-only. The user can focus the text box, but the list adds and removes nothing, and
   * the chips show no remove button.
   *
   * @defaultValue false
   */
  readonly readOnly?: boolean | undefined;
  /**
   * Whether the list must have a value before the form can submit. The hidden inputs get the native `required`,
   * and the text box gets `aria-required`.
   *
   * @defaultValue false
   */
  readonly required?: boolean | undefined;
  /**
   * Whether the value is not valid. The text box gets `aria-invalid` only after the user has left the list or has
   * tried to submit the form.
   *
   * @defaultValue false
   */
  readonly invalid?: boolean | undefined;
  /**
   * Whether an async check of the value is running.
   *
   * @defaultValue false
   */
  readonly pending?: boolean | undefined;
  /**
   * Whether the user has left the list. A value you pass wins. When not set, the list sets it after focus first
   * leaves it.
   *
   * @remarks
   * Set it back to `false` when you reset the form from code: a typed text that is no chip then goes.
   */
  readonly touched?: boolean | undefined;
  /**
   * Called when the focus leaves the list. It is not called when the focus moves between its chips and the text box.
   *
   * @example
   * <ChipList aria-label="Tags" onBlur={() => setTouched(true)} />
   *
   * @cckSemantic none
   * @cckParity A native event of the element, called only when the focus leaves the whole list.
   */
  readonly onBlur?: ((event: FocusEvent<HTMLElement>) => void) | undefined;
  /**
   * Whether the user has added or removed a value. A value you pass wins. When not set, the list sets it after the
   * first change.
   */
  readonly dirty?: boolean | undefined;
  /**
   * Whether the user has tried to submit the form. A value you pass wins, so you can bind the submit state of a
   * form library.
   *
   * When not set, a `submit` event of the form sets it, also a canceled one, and a form reset clears it.
   */
  readonly submitted?: boolean | undefined;
  /**
   * Whether the list is hidden. It sets the native `hidden`. When not set, the list shows.
   *
   * @cckSemantic none
   * @cckParity A native attribute of the element.
   */
  readonly hidden?: boolean | undefined;
  /**
   * Replaces the root element. Pass an element, or a function of the root props that returns an element.
   *
   * When not set, the root is a `<div>`.
   *
   * @remarks
   * The chips and the text box stay. The element form keeps the `ref` of the element. The function form does not
   * work from a Server Component.
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   */
  readonly render?: RenderProp<ChipListRenderProps, undefined> | undefined;
}
