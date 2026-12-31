import type { Component } from 'vue';
import type { OverlayAlign, OverlaySide } from '@cocokits/cdk/positioning';
import type { AsTag } from '@cocokits/vue-core';

/** The `as` and `asChild` props every part has; their TSDoc is the same on each part. */
export interface AutocompletePartProps {
  /**
   * The tag or component to render in place of the element of the part. The part keeps its role, state, ids and
   * handlers. It is ignored with `asChild`.
   *
   * When not set, the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the part merges onto its first child element or component, instead of rendering its own element. The
   * child keeps its own props and gets the role, the classes and the `data-*` attributes of the part. When not set,
   * the part renders its own element.
   *
   * @cckShared
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * The text input. It renders an `<input>` with the role `combobox`. It sets `aria-expanded`, `aria-autocomplete="list"`, `aria-haspopup="listbox"` and, while the list is mounted, `aria-controls`.
 *
 * Name it with the label of a `FormField` (put the `FormField` around the input or around the root), or with `aria-label` or `aria-labelledby`. The list gets the same name. Native input attributes and listeners fall through to it, but it never has a `name`: the hidden inputs of the root carry the value.
 *
 * Bind the text with `v-model`.
 *
 * @example
 * <AutocompleteInput v-model="text" aria-label="Fruit" />
 * @cckPart input
 */
export interface AutocompleteInputProps<T = string> extends AutocompletePartProps {
  /**
   * The text of the input, bound with `v-model`. Typing, a choice, the clear part and a list that closes without a choice change it. When not set, the Autocomplete keeps the text, which starts as the label of the value.
   *
   * It is never emitted when the value changes from outside: the text then follows the label of the new value.
   *
   * @example
   * <AutocompleteInput v-model="text" aria-label="City" />
   * @cckSemantic autocomplete.inputValue
   * @cckParity On a different part in some frameworks.
   * @defaultValue The text of the value
   */
  readonly modelValue?: string | undefined;
  /**
   * The modifiers of `v-model`, as in `v-model.trim`. Vue fills it. The component declares it so the modifiers do not reach the DOM.
   * @internal
   * @cckSemantic none
   * @cckParity Only this framework has this member.
   */
  readonly modelModifiers?: Record<string, true> | undefined;
  /**
   * A function that turns a value into the text of the input. The text of a value is never read from its option, because the options are not in the page while the list is closed. When not set, the text is `String(value)`.
   *
   * @remarks
   * A typed text is its own text. A value you set yourself can be a typed text, for example from a saved form. The function can get that string. When it gives no text for it, the string itself is shown.
   *
   * @example
   * <AutocompleteInput :display-value="(user) => user.name" aria-label="User" />
   * @cckSemantic autocomplete.itemToStringLabel
   * @cckParity On a different part in some frameworks.
   * @defaultValue String
   */
  readonly displayValue?: ((value: T) => string) | undefined;
}

/** The events of the `AutocompleteInput`. */
export interface AutocompleteInputEmits {
  /**
   * Emits with the new text after the user changes it. `v-model` listens to it. It is never emitted when the value of the Autocomplete changes from outside.
   *
   * @example
   * <AutocompleteInput :model-value="text" @update:model-value="(value) => console.log(value)" aria-label="City" />
   * @cckSemantic autocomplete.inputValueChange
   * @cckParity The `update:modelValue` event is the only change event.
   */
  'update:modelValue': [text: string];
}

/**
 * The button that empties the value and the text, and moves the focus to the input. It renders a `<button type="button">`, native `hidden` while there is nothing to clear. It is not a tab stop.
 *
 * Its content replaces the icon: your content, else the icon the theme names in `components.autocomplete.icons`, else the default `close`.
 *
 * @example
 * <AutocompleteCancel />
 * @cckPart clear
 */
export type AutocompleteCancelProps = AutocompletePartProps;

/**
 * The list of options. It renders a `<div role="listbox">` in the overlay container, not next to the input. It renders only while the Autocomplete is open, and while its exit animation runs.
 *
 * The focus stays in the input. The list opens on `side` and `align`, and flips and shifts to stay in view. Put `AutocompleteItem`, `AutocompleteGroup`, `AutocompleteSeparator` and `AutocompleteEmpty` elements inside it.
 *
 * It takes the name of the input, unless you give it an `aria-label` or an `aria-labelledby`.
 *
 * @example
 * <AutocompleteContent>
 *   <AutocompleteItem value="Apple">
 *     <AutocompleteItemIndicator />
 *     <AutocompleteItemText>Apple</AutocompleteItemText>
 *   </AutocompleteItem>
 *   <AutocompleteEmpty>No fruit found</AutocompleteEmpty>
 * </AutocompleteContent>
 * @cckPart content
 */
export interface AutocompleteContentProps extends AutocompletePartProps {
  /**
   * The side of the input (or the field box) where the list prefers to open. `left` and `right` are the same in a right-to-left app. The list opens on the other side when there is no room. When neither `left` nor `right` has room, it opens below, or above.
   * @cckSemantic autocomplete.content.side
   * @defaultValue 'bottom'
   */
  readonly side?: OverlaySide | undefined;
  /**
   * How the list lines up with the edge of the input. It moves the popup, not its text.
   * @cckSemantic autocomplete.content.align
   * @defaultValue 'start'
   */
  readonly align?: OverlayAlign | undefined;
}

/**
 * One option in the list. It renders a `<div role="option">`. Put an `AutocompleteItemIndicator` and an `AutocompleteItemText` inside it, and no control.
 *
 * A click chooses it, unless it is disabled. Native attributes and listeners fall through to it.
 *
 * @example
 * <AutocompleteItem value="Apple">
 *   <AutocompleteItemIndicator />
 *   <AutocompleteItemText>Apple</AutocompleteItemText>
 * </AutocompleteItem>
 * @typeParam T - The type of the value. The default is `string`.
 * @cckPart option
 */
export interface AutocompleteItemProps<T = string> extends AutocompletePartProps {
  /**
   * The value of the option. The Autocomplete holds it when the user chooses the option.
   * @cckSemantic autocomplete.option.value
   */
  readonly value: T;
  /**
   * Whether the option is disabled. The user cannot choose it, and keys skip it. A disabled group also disables it.
   *
   * When not set, the `optionConfig` of the Autocomplete decides.
   * @defaultValue false
   */
  readonly disabled?: boolean | undefined;
  /**
   * The text that the filter matches. When not set, the text of the `AutocompleteItemText` counts.
   * @cckSemantic autocomplete.option.textValue
   * @cckParity Not available in every framework.
   */
  readonly textValue?: string | undefined;
  /**
   * The `id` of the option element. The input uses it as `aria-activedescendant` while the option is highlighted. When not set, an id is made for you.
   * @cckSemantic autocomplete.option.id
   * @defaultValue generated
   * @cckParity A native `id` on the option element.
   */
  readonly id?: string | undefined;
}

/**
 * The events of the `AutocompleteItem`.
 *
 * @typeParam T - The type of the value. The default is `string`.
 */
export interface AutocompleteItemEmits<T = string> {
  /**
   * Emits after the user chooses the option with a click or Enter. The `detail` of the event holds the `originalEvent` and the `value`. The choice cannot be stopped.
   *
   * @example
   * <AutocompleteItem value="Apple" @select="(event) => console.log(event.detail.value)">
   *   ...
   * </AutocompleteItem>
   * @cckSemantic autocomplete.optionSelected
   * @cckParity The Item part emits it.
   */
  select: [event: CustomEvent<{ originalEvent: Event; value: T }>];
}

/**
 * The text of an option. It renders a `<span>`. The filter matches its text, unless the option has a `textValue`.
 *
 * @example
 * <AutocompleteItemText>Apple</AutocompleteItemText>
 * @cckPart optionContent
 */
export type AutocompleteItemTextProps = AutocompletePartProps;

/**
 * The mark that shows an option is chosen. It renders a `<span aria-hidden="true">`. It draws only while the option is chosen.
 *
 * @remarks
 * Content you give it replaces the icon: your content, else the icon the theme names in `components.autocomplete.icons`, else the default `check`.
 *
 * @example
 * <AutocompleteItemIndicator />
 * @cckPart optionIndicator
 */
export type AutocompleteItemIndicatorProps = AutocompletePartProps;

/**
 * Decorative content before the text of an option, such as an icon or an avatar. It renders a `<span aria-hidden="true">`.
 *
 * @example
 * <AutocompleteOptionLeading><SvgIcon icon-name="house" /></AutocompleteOptionLeading>
 * @cckPart optionLeading
 */
export type AutocompleteOptionLeadingProps = AutocompletePartProps;

/**
 * A smaller text under the text of an option. It renders a `<span>`. The option points to it with `aria-describedby`.
 *
 * @example
 * <AutocompleteOptionDescription>Sweet and crisp</AutocompleteOptionDescription>
 * @cckPart optionDescription
 */
export type AutocompleteOptionDescriptionProps = AutocompletePartProps;

/**
 * A group of options with a label. It renders a `<div role="group">` named by its `AutocompleteLabel`. It is hidden while the text matches none of its options.
 *
 * @example
 * <AutocompleteGroup>
 *   <AutocompleteLabel>Citrus</AutocompleteLabel>
 *   <AutocompleteItem value="Lemon"><AutocompleteItemText>Lemon</AutocompleteItemText></AutocompleteItem>
 * </AutocompleteGroup>
 * @cckPart optionGroup
 */
export interface AutocompleteGroupProps extends AutocompletePartProps {
  /**
   * Whether the group is disabled. The user cannot choose its options.
   * @defaultValue false
   * @cckSemantic autocomplete.optionGroup.disabled
   */
  readonly disabled?: boolean | undefined;
}

/**
 * The name of a group. It renders a `<div>`. It must not be interactive.
 *
 * @example
 * <AutocompleteLabel>Citrus</AutocompleteLabel>
 * @cckPart optionGroupLabel
 */
export type AutocompleteLabelProps = AutocompletePartProps;

/**
 * A decorative line between options. It renders a `<div role="none">`.
 *
 * @example
 * <AutocompleteSeparator />
 * @cckPart separator
 */
export type AutocompleteSeparatorProps = AutocompletePartProps;

/**
 * What the list says while no option matches the text. It renders a `<div role="status">`, mounted with the list, and its text shows only while no option matches. With one, the list stays open when nothing matches.
 *
 * @example
 * <AutocompleteEmpty>No fruit found</AutocompleteEmpty>
 * @cckPart empty
 */
export type AutocompleteEmptyProps = AutocompletePartProps;
