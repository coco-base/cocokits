import type { ComponentPropsWithRef, HTMLAttributes, ReactElement, ReactNode, RefCallback } from 'react';
import type { ProgressStatus, ProgressValueLabel } from '@cocokits/machines/progress';
import type { RenderProp } from '../internal/render-element';

export type { ProgressStatus, ProgressValueLabel };

/** The state of every Progress part that the function form of `render` receives. */
export interface ProgressState {
  /** Whether the progress has no value (`indeterminate`), a value below `max` (`progressing`) or is `complete`. */
  readonly status: ProgressStatus;
}

/**
 * The props that the function form of `render` receives: the native props merged with the props of the part. Pass
 * all of them, `ref` and `children` included, to one element.
 */
export interface ProgressRenderProps extends Omit<HTMLAttributes<HTMLElement>, 'color' | 'children'> {
  /** Any `data-*` attribute, such as `data-indeterminate`, `data-complete` and the theme options. */
  readonly [attribute: `data-${string}`]: string | undefined;
  /** The merged ref: the `ref` of the part and the `ref` of the rendered element. */
  readonly ref: RefCallback<HTMLElement>;
  /** The children of the part, as you wrote them. */
  readonly children: ReactNode;
}

/** A Progress part: a function component with its `displayName`. */
export interface ProgressPart<P> {
  (props: P): ReactElement;
  displayName: string;
}

/** The `render` prop of every part. */
interface ProgressRenderProp {
  /**
   * Replaces the `<span>` of the part. Pass an element, or a function of the merged props and the
   * {@link ProgressState}. The function must pass all props on, `ref` and `children` included, to one element.
   *
   * When not set, the part renders a `<span>`.
   *
   * @cckSemantic none
   * @cckParity Replaces the rendered element with the `render` prop.
   * @cckShared
   */
  readonly render?: RenderProp<ProgressRenderProps, ProgressState> | undefined;
}

/** Props of the {@link ProgressRoot}. Native `span` props pass through, and `ref` reaches the element. */
export interface ProgressRootProps extends Omit<ComponentPropsWithRef<'span'>, 'color'>, ProgressRenderProp {
  /**
   * The `Progress.Track`, `Progress.Label` and `Progress.Value` of the progress. When not set, it is empty.
   *
   * @example
   * <Progress.Root value={40} aria-label="Upload">
   *   <Progress.Track><Progress.Indicator /></Progress.Track>
   * </Progress.Root>
   */
  children?: ReactNode | undefined;
  /**
   * How far the task has come, from `min` to `max`. A number outside the range is clamped. Leave it out, or give
   * `null`, for a task of unknown size: the progress is indeterminate and has no `aria-valuenow`.
   *
   * @defaultValue null
   * @example
   * <Progress.Root value={42} aria-label="Upload" />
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
   * <Progress.Root value={4} max={12} format={{ style: 'unit', unit: 'megabyte' }} aria-label="Upload" />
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
   * <Progress.Root value={3} max={5} getValueLabel={(value, max) => `Step ${value} of ${max}`} aria-label="Setup" />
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
  id?: string | undefined;
  /**
   * The name of the progress as text. A progress needs a name: a `Progress.Label`, this prop or `aria-labelledby`.
   *
   * When not set, the name comes from the `Progress.Label`; a progress with none has no name.
   *
   * @example
   * <Progress.Root value={42} aria-label="Uploading photos" />
   * @cckSemantic progress.ariaLabel
   */
  'aria-label'?: string | undefined;
  /**
   * The id of the element that names the progress. When set, it replaces the link to the `Progress.Label`.
   *
   * When not set, the root points at the `Progress.Label`, unless `aria-label` is set.
   *
   * @cckSemantic progress.ariaLabelledBy
   */
  'aria-labelledby'?: string | undefined;
}

/** Props of the {@link ProgressTrack}. Native `span` props pass through, and `ref` reaches the element. */
export interface ProgressTrackProps extends Omit<ComponentPropsWithRef<'span'>, 'color'>, ProgressRenderProp {
  /**
   * The `Progress.Indicator`. When not set, the track is empty.
   *
   * @example
   * <Progress.Track><Progress.Indicator /></Progress.Track>
   * @cckSemantic progress.default
   */
  children?: ReactNode | undefined;
}

/** Props of the {@link ProgressIndicator}. Native `span` props pass through, and `ref` reaches the element. */
export interface ProgressIndicatorProps extends Omit<ComponentPropsWithRef<'span'>, 'color'>, ProgressRenderProp {
  /**
   * Your own content inside the indicator, such as a mark at its end. When not set, the indicator is empty.
   *
   * @example
   * <Progress.Indicator>
   *   <span aria-hidden="true">▸</span>
   * </Progress.Indicator>
   * @cckSemantic progress.default
   */
  children?: ReactNode | undefined;
}

/** Props of the {@link ProgressLabel}. Native `span` props pass through, and `ref` reaches the element. */
export interface ProgressLabelProps extends Omit<ComponentPropsWithRef<'span'>, 'color'>, ProgressRenderProp {
  /**
   * The text that names the progress. Its `id` is `<root id>-label` and the root points at it.
   *
   * When not set, the label is empty.
   *
   * @example
   * <Progress.Label>Uploading photos</Progress.Label>
   * @cckSemantic progress.default
   */
  children?: ReactNode | undefined;
}

/** Props of the {@link ProgressValue}. Native `span` props pass through, and `ref` reaches the element. */
export interface ProgressValueProps extends Omit<ComponentPropsWithRef<'span'>, 'color'>, ProgressRenderProp {
  /**
   * Your own content for the value. When not set, the part shows the value text, such as `42%`. Your content does not
   * change `aria-valuetext`.
   *
   * @example
   * <Progress.Value>4 of 12 files</Progress.Value>
   * @cckSemantic progress.default
   */
  children?: ReactNode | undefined;
}
