import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { stubTopLayer } from '../../time-picker/tests/fixtures';

/** What each test file of the lock cases needs before and after a test. */
export function stubLockEnvironment(): void {
  beforeEach(() => {
    stubTopLayer();
    // A Time picker without options logs that it has nothing to choose from.
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });
}
