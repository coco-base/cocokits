import type { ComponentPropsWithRef, ReactElement, ReactNode } from 'react';
import type { OverlayAlign, OverlaySide } from '@cocokits/cdk/positioning';
import type { AutocompleteRender } from './autocomplete.types';

/** The `render` prop every part has; its TSDoc is repeated on each part's props. */
interface AutocompleteRenderOption {
  /**
   * Replaces the element that the part renders. Pass an element, or a function of the merged props that returns an element. The function must pass all props on, `ref` included, to one element.
   *
   * When not set, the part renders its own element.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: AutocompleteRender | undefined;
}

/**
 * Props of the {@link AutocompleteInput}. Native `input` props pass through, `aria-*` included. The input never has a
 * `name`: the hidden inputs of the root carry the value.
 */
export interface AutocompleteInputProps
  extends
    Omit<ComponentPropsWithRef<'input'>, 'color' | 'value' | 'defaultValue' | 'name' | 'type' | 'children'>,
    AutocompleteRenderOption {
  /**
   * The accessible name of the input. When not set, name it with the Label of a `FormField` or with `aria-labelledby`. The list takes the same name unless it has its own.
   * @cckSemantic autocomplete.input.aria-label
   */
  readonly 'aria-label'?: string | undefined;
  /**
   * The id of the element that names the input. The list takes the same name unless it has its own. When not set, no element names the input through this prop.
   * @cckSemantic autocomplete.input.aria-labelledby
   */
  readonly 'aria-labelledby'?: string | undefined;
  /**
   * The ids of the elements that describe the input. A `FormField` adds its own ids to them. When not set, the input has no description of its own.
   * @cckSemantic autocomplete.input.aria-describedby
   */
  readonly 'aria-describedby'?: string | undefined;
}

/** Props of the {@link AutocompleteClear}. Native `button` props pass through. */
export interface AutocompleteClearProps
  extends Omit<ComponentPropsWithRef<'button'>, 'color' | 'type'>, AutocompleteRenderOption {
  /**
   * The content of the button. When not set, it holds the icon the theme names in `components.autocomplete.icons`, else the default `close`.
   *
   * @example
   * <Autocomplete.Clear>
   *   <SvgIcon iconName="close" />
   * </Autocomplete.Clear>
   * @cckSemantic autocomplete.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of the {@link AutocompleteContent}. Native `div` props pass through. */
export interface AutocompleteContentProps
  extends Omit<ComponentPropsWithRef<'div'>, 'color'>, AutocompleteRenderOption {
  /**
   * The options, the groups, the separators and the empty part. When not set, the list is empty.
   *
   * @example
   * <Autocomplete.Content>
   *   <Autocomplete.Item value="Apple">
   *     <Autocomplete.ItemIndicator />
   *     <Autocomplete.ItemText>Apple</Autocomplete.ItemText>
   *   </Autocomplete.Item>
   *   <Autocomplete.Empty>No fruit found</Autocomplete.Empty>
   * </Autocomplete.Content>
   * @cckSemantic autocomplete.default
   */
  readonly children?: ReactNode | undefined;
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
  /**
   * The name of the list when it differs from the name of the input. When not set, the list takes the name of the input.
   * @cckSemantic autocomplete.content.aria-label
   */
  readonly 'aria-label'?: string | undefined;
  /**
   * The id of the element that names the list when it differs from the name of the input. When not set, the list takes the name of the input.
   * @cckSemantic autocomplete.content.aria-labelledby
   */
  readonly 'aria-labelledby'?: string | undefined;
}

/**
 * Props of the {@link AutocompleteItem}. Native `div` props pass through; its content must not be interactive.
 *
 * @typeParam T - The type of the value. Defaults to `string`.
 */
export interface AutocompleteItemProps<T = string>
  extends Omit<ComponentPropsWithRef<'div'>, 'color'>, AutocompleteRenderOption {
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
   * The text that the filter matches. When not set, the text of the `Autocomplete.ItemText` counts.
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
  /**
   * The content of the option: an `Autocomplete.ItemIndicator` and an `Autocomplete.ItemText`. It must not be interactive.
   * When not set, the option shows no text.
   *
   * @example
   * <Autocomplete.Item value="Apple">
   *   <Autocomplete.ItemIndicator />
   *   <Autocomplete.ItemText>Apple</Autocomplete.ItemText>
   * </Autocomplete.Item>
   * @cckSemantic autocomplete.default
   */
  readonly children?: ReactNode | undefined;
}

/** The {@link AutocompleteItem}: a generic function component, `Autocomplete.Item<T>`, with its `displayName`. */
export interface AutocompleteItemComponent {
  <T = string>(props: AutocompleteItemProps<T>): ReactElement;
  displayName: string;
}

/** Props of the {@link AutocompleteItemText}: native `span` props and `render`. */
export interface AutocompleteItemTextProps
  extends Omit<ComponentPropsWithRef<'span'>, 'color'>, AutocompleteRenderOption {
  /**
   * The text of the option. The filter matches it, unless the option has a `textValue`.
   *
   * It must not be interactive. When not set, the option shows no text.
   *
   * @example
   * <Autocomplete.ItemText>Apple</Autocomplete.ItemText>
   * @cckSemantic autocomplete.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of the {@link AutocompleteItemIndicator}: native `span` props and `render`. */
export interface AutocompleteItemIndicatorProps
  extends Omit<ComponentPropsWithRef<'span'>, 'color'>, AutocompleteRenderOption {
  /**
   * The mark to draw. When not set, the icon the theme names in `components.autocomplete.icons` shows, else the default `check`.
   *
   * @example
   * <Autocomplete.ItemIndicator>
   *   <SvgIcon iconName="check" />
   * </Autocomplete.ItemIndicator>
   * @cckSemantic autocomplete.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of the {@link AutocompleteOptionLeading}: native `span` props and `render`. */
export interface AutocompleteOptionLeadingProps
  extends Omit<ComponentPropsWithRef<'span'>, 'color'>, AutocompleteRenderOption {
  /**
   * The decorative content before the text of an option, such as an icon or an avatar. When not set, the part is empty.
   *
   * @example
   * <Autocomplete.OptionLeading><SvgIcon iconName="house" /></Autocomplete.OptionLeading>
   * @cckSemantic autocomplete.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of the {@link AutocompleteOptionDescription}: native `span` props and `render`. */
export interface AutocompleteOptionDescriptionProps
  extends Omit<ComponentPropsWithRef<'span'>, 'color'>, AutocompleteRenderOption {
  /**
   * A smaller text under the text of an option. The option points to it with `aria-describedby`. When not set, the part is empty.
   *
   * @example
   * <Autocomplete.OptionDescription>Sweet and crisp</Autocomplete.OptionDescription>
   * @cckSemantic autocomplete.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of the {@link AutocompleteGroup}. Native `div` props pass through. */
export interface AutocompleteGroupProps extends Omit<ComponentPropsWithRef<'div'>, 'color'>, AutocompleteRenderOption {
  /**
   * Whether the group is disabled. The user cannot choose its options.
   * @defaultValue false
   * @cckSemantic autocomplete.optionGroup.disabled
   */
  readonly disabled?: boolean | undefined;
  /**
   * An `Autocomplete.GroupLabel` and the options of the group. When not set, the group is empty.
   *
   * @example
   * <Autocomplete.Group>
   *   <Autocomplete.GroupLabel>Citrus</Autocomplete.GroupLabel>
   *   <Autocomplete.Item value="Lemon"><Autocomplete.ItemText>Lemon</Autocomplete.ItemText></Autocomplete.Item>
   * </Autocomplete.Group>
   * @cckSemantic autocomplete.default
   */
  readonly children?: ReactNode | undefined;
}

/** Props of the {@link AutocompleteGroupLabel}: native `div` props and `render`. */
export interface AutocompleteGroupLabelProps
  extends Omit<ComponentPropsWithRef<'div'>, 'color'>, AutocompleteRenderOption {
  /**
   * The label of the group, as text or markup. It must not be interactive. When not set, the group has no name.
   *
   * @example
   * <Autocomplete.GroupLabel>Citrus</Autocomplete.GroupLabel>
   * @cckSemantic autocomplete.label
   */
  readonly children?: ReactNode | undefined;
}

/** Props of the {@link AutocompleteSeparator}: native `div` props and `render`. */
export interface AutocompleteSeparatorProps
  extends Omit<ComponentPropsWithRef<'div'>, 'color'>, AutocompleteRenderOption {}

/** Props of the {@link AutocompleteEmpty}: native `div` props and `render`. */
export interface AutocompleteEmptyProps extends Omit<ComponentPropsWithRef<'div'>, 'color'>, AutocompleteRenderOption {
  /**
   * What the list says while no option matches the text. Its text shows only then. When not set, the part is empty.
   *
   * @example
   * <Autocomplete.Empty>No fruit found</Autocomplete.Empty>
   * @cckSemantic autocomplete.default
   */
  readonly children?: ReactNode | undefined;
}
