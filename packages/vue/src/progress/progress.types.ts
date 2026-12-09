import type { Component } from 'vue';
import type { ProgressStatus, ProgressValueLabel } from '@cocokits/machines/progress';
import type { AsTag } from '@cocokits/vue-core';

export type { ProgressStatus, ProgressValueLabel };

/**
 * The `as` and `asChild` props every Progress part has. Each part renders a `<span>` by default.
 */
export interface ProgressPartProps {
  /**
   * The tag or component to render in place of the `<span>`. It is ignored with `asChild`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with `as`.
   * @defaultValue 'span'
   */
  readonly as?: AsTag | Component | undefined;
  /**
   * Whether the part merges onto its first child element or component, instead of rendering its own element. The
   * child keeps its own props and gets the class and the attributes of the part. When not set, the part renders its
   * own element.
   *
   * @cckSemantic none
   * @cckParity Merges the props onto the single child.
   * @defaultValue false
   */
  readonly asChild?: boolean | undefined;
}

/**
 * How far a task has come, as a bar or, in a theme, a ring. It renders a `<span role="progressbar">` and holds a
 * `ProgressTrack` with a `ProgressIndicator`, and optionally a `ProgressLabel` and a `ProgressValue`.
 *
 * A progress needs a name: put a `ProgressLabel` in it, or give `aria-label` or `aria-labelledby`. Without a value
 * the progress is indeterminate (busy). It never changes its value; your code does.
 *
 * Native attributes pass through to the element, except the five the progress owns: `role`, `aria-valuenow`,
 * `aria-valuemin`, `aria-valuemax` and `aria-valuetext`.
 *
 * @example
 * <ProgressRoot :value="40">
 *   <ProgressTrack><ProgressIndicator /></ProgressTrack>
 *   <ProgressLabel>Uploading</ProgressLabel>
 *   <ProgressValue />
 * </ProgressRoot>
 *
 * @cckPart root
 */
export interface ProgressRootProps extends ProgressPartProps {
  /**
   * How far the task has come, from `min` to `max`. A number outside the range is clamped. Leave it out, or give
   * `null`, for a task of unknown size: the progress is indeterminate and has no `aria-valuenow`.
   *
   * @defaultValue null
   * @example
   * <ProgressRoot :value="42" aria-label="Upload" />
   * @cckSemantic progress.value
   */
  readonly value?: number | null | undefined;
  /**
   * The smallest value.
   *
   * @defaultValue 0
   * @cckSemantic progress.min
   */
  readonly min?: number | undefined;
  /**
   * The largest value. The progress is complete when the value reaches it.
   *
   * @defaultValue 100
   * @cckSemantic progress.max
   */
  readonly max?: number | undefined;
  /**
   * How the value text is written, as `Intl.NumberFormat` options. With `style: 'percent'` it formats the fraction
   * of the range; any other style formats the value.
   *
   * When not set, the `format` of the config, else a whole percent such as `42%`.
   *
   * @example
   * <ProgressRoot :value="4" :max="12" :format="{ style: 'unit', unit: 'megabyte' }" aria-label="Upload" />
   * @cckSemantic progress.format
   */
  readonly format?: Intl.NumberFormatOptions | undefined;
  /**
   * The language of the value text, a BCP 47 tag such as `de-DE`.
   *
   * When not set, the `locale` of the app-wide config, else `en-US`.
   *
   * @cckSemantic progress.locale
   */
  readonly locale?: string | undefined;
  /**
   * Writes the whole value text from the value (inside `min` and `max`) and `max`. The Value part shows it and
   * `aria-valuetext` carries it. It is called only when there is a value.
   *
   * When not set, the text comes from `format`.
   *
   * @example
   * <ProgressRoot :value="3" :max="5" :get-value-label="(value, max) => `Step ${value} of ${max}`" aria-label="Setup" />
   * @cckSemantic progress.getValueLabel
   */
  readonly getValueLabel?: ProgressValueLabel | undefined;
  /**
   * The id of the root. The label's id follows it: `<id>-label`.
   *
   * When not set, an id is generated; it is the same on the server and the client.
   *
   * @cckSemantic progress.id
   */
  readonly id?: string | undefined;
  /**
   * The name of the progress as text. A progress needs a name: a `ProgressLabel`, this prop or `aria-labelledby`.
   *
   * When not set, the name comes from the `ProgressLabel`; a progress with none has no name.
   *
   * @cckSemantic progress.ariaLabel
   * @remarks Write it as `aria-label` in a template. The prop is its camel-case form.
   */
  readonly ariaLabel?: string | undefined;
  /**
   * The id of the element that names the progress. When set, it replaces the link to the `ProgressLabel`.
   *
   * When not set, the root points at the `ProgressLabel`, unless `aria-label` is set.
   *
   * @cckSemantic progress.ariaLabelledBy
   * @remarks Write it as `aria-labelledby` in a template. The prop is its camel-case form.
   */
  readonly ariaLabelledby?: string | undefined;
}

/**
 * The full length of the task. It renders a `<span>` that holds the `ProgressIndicator`.
 *
 * @example
 * <ProgressTrack><ProgressIndicator /></ProgressTrack>
 *
 * @cckPart track
 */
export type ProgressTrackProps = ProgressPartProps;

/**
 * The done part. It renders an empty `<span>`; the theme draws its length from `--progress-percent`.
 *
 * @example
 * <ProgressIndicator />
 *
 * @cckPart indicator
 */
export type ProgressIndicatorProps = ProgressPartProps;

/**
 * The text that names the progress. It renders a `<span>` whose `id` is `<root id>-label`, and the root points at
 * it with `aria-labelledby`, also in the server HTML.
 *
 * @example
 * <ProgressLabel>Uploading photos</ProgressLabel>
 *
 * @cckPart label
 */
export type ProgressLabelProps = ProgressPartProps;

/**
 * The value as text. It renders a `<span aria-hidden="true">` that shows the value text, such as `42%`, or your own
 * content.
 *
 * @remarks Your content does not change `aria-valuetext`. The part is empty when there is no value.
 *
 * @example
 * <ProgressValue />
 *
 * @cckPart value
 */
export type ProgressValueProps = ProgressPartProps;
