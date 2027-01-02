'use client';

import { useCallback, useRef, useState } from 'react';
import { useIsomorphicLayoutEffect } from '../internal/use-isomorphic-layout-effect';

/**
 * Renders the list again when a written chip comes or goes by itself. The chips after it then have another entry, and
 * each chip reads its entry after its own render. The chips that mount with the list need no second render.
 *
 * @param written - Whether the author writes the chips. The list renders the chips that it draws itself.
 * @returns What a chip calls when it comes and when it goes; `undefined` for drawn chips.
 */
export function useChipsChange(written: boolean): (() => void) | undefined {
  const isMounted = useRef(false);
  const [, setCount] = useState(0);
  useIsomorphicLayoutEffect(() => {
    isMounted.current = true;
  }, []);
  const onChange = useCallback((): void => {
    if (isMounted.current) setCount((count) => count + 1);
  }, []);
  return written ? onChange : undefined;
}
