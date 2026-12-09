import { ProgressIndicator } from './progress-indicator';
import { ProgressLabel } from './progress-label';
import { ProgressRoot } from './progress-root';
import { ProgressTrack } from './progress-track';
import { ProgressValue } from './progress-value';
import type {
  ProgressIndicatorProps,
  ProgressLabelProps,
  ProgressPart,
  ProgressRootProps,
  ProgressTrackProps,
  ProgressValueProps,
} from './progress.types';

/** The shape of the {@link Progress} namespace. */
interface ProgressNamespace {
  readonly Root: ProgressPart<ProgressRootProps>;
  readonly Track: ProgressPart<ProgressTrackProps>;
  readonly Indicator: ProgressPart<ProgressIndicatorProps>;
  readonly Label: ProgressPart<ProgressLabelProps>;
  readonly Value: ProgressPart<ProgressValueProps>;
}

/**
 * The Progress parts as a namespace: `Progress.Root`, `Progress.Track`, `Progress.Indicator`, `Progress.Label` and
 * `Progress.Value`. How far a task has come, or that it is busy.
 */
export const Progress: ProgressNamespace = {
  Root: ProgressRoot,
  Track: ProgressTrack,
  Indicator: ProgressIndicator,
  Label: ProgressLabel,
  Value: ProgressValue,
};
