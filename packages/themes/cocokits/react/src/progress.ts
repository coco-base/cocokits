import { Progress as BaseProgress } from '@cocokits/react/progress';
import { ProgressRoot, type ProgressRootComponent } from './progress-root';

/** The cocokits {@link Progress} parts: the themed `Root` and the base `Track`, `Indicator`, `Label` and `Value`. */
interface ProgressNamespace {
  readonly Root: ProgressRootComponent;
  readonly Track: typeof BaseProgress.Track;
  readonly Indicator: typeof BaseProgress.Indicator;
  readonly Label: typeof BaseProgress.Label;
  readonly Value: typeof BaseProgress.Value;
}

/**
 * The cocokits Progress as a namespace: the themed `Progress.Root` and the base `Progress.Track`,
 * `Progress.Indicator`, `Progress.Label` and `Progress.Value`, which the theme styles through the options of the root.
 */
export const Progress: ProgressNamespace = {
  Root: ProgressRoot,
  Track: BaseProgress.Track,
  Indicator: BaseProgress.Indicator,
  Label: BaseProgress.Label,
  Value: BaseProgress.Value,
};
