// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('@cocokits/react/progress entry import safety', () => {
  it('imports in plain Node, without window or document, and exports the parts', async () => {
    expect(typeof document).toBe('undefined');
    const progress = await import('../index');
    expect(Object.keys(progress).sort()).toEqual([
      'Progress',
      'ProgressConfigProvider',
      'ProgressIndicator',
      'ProgressLabel',
      'ProgressRoot',
      'ProgressTrack',
      'ProgressValue',
    ]);
    expect(progress.Progress.Root).toBe(progress.ProgressRoot);
    expect(progress.Progress.Track).toBe(progress.ProgressTrack);
    expect(progress.Progress.Indicator).toBe(progress.ProgressIndicator);
    expect(progress.Progress.Label).toBe(progress.ProgressLabel);
    expect(progress.Progress.Value).toBe(progress.ProgressValue);
    expect(
      [
        progress.ProgressRoot,
        progress.ProgressTrack,
        progress.ProgressIndicator,
        progress.ProgressLabel,
        progress.ProgressValue,
      ].map((part) => part.displayName),
    ).toEqual(['Progress.Root', 'Progress.Track', 'Progress.Indicator', 'Progress.Label', 'Progress.Value']);
    // The first dynamic import compiles the whole entry; under a parallel run it can pass the default timeout.
  }, 60_000);
});
