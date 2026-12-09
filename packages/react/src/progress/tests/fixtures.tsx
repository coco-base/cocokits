import type { ReactElement } from 'react';
import { Progress, type ProgressRootProps } from '../index';

/** A Progress with every part and a Label. */
export function Example(props: ProgressRootProps): ReactElement {
  return (
    <Progress.Root {...props}>
      <Progress.Track>
        <Progress.Indicator />
      </Progress.Track>
      <Progress.Label>Upload</Progress.Label>
      <Progress.Value />
    </Progress.Root>
  );
}
