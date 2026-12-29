import { describe, expect, it } from 'vitest';

describe('@cocokits/cdk/focus import safety', () => {
  it('imports in node without window or document', async () => {
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    expect(Object.keys(entry).sort()).toEqual([
      'captureFocusReturn',
      'closeNativeDialog',
      'connectFocusGuards',
      'connectSegmentInput',
      'createFocusVisit',
      'deepActiveElement',
      'focusAfterClose',
      'focusFirst',
      'focusOnPress',
      'focusedElement',
      'getTabbables',
      'isFocused',
      'leaveOnEmptyPress',
      'makeOutsideInert',
      'moveFocusInFrame',
      'scheduleFocus',
      'showDialog',
      'showModalDialog',
      'trackFocusVisible',
      'trackPressStart',
      'whenFocusLeaves',
    ]);
  });
});
