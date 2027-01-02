'use client';

import { useState } from 'react';

/**
 * A blocked submit: the browser found the hidden input invalid. The field then counts as invalid and submitted, until
 * the time of its value changes. An equal date in another object is no change.
 *
 * @param time - The time of the value, `undefined` without one.
 * @returns Whether a submit is blocked, and its setter.
 */
export function useBlockedSubmit(time: number | undefined): readonly [boolean, (blocked: boolean) => void] {
  const [blocked, setBlocked] = useState(false);
  const [seenTime, setSeenTime] = useState(time);
  if (seenTime !== time) {
    setSeenTime(time);
    setBlocked(false);
  }
  return [blocked, setBlocked];
}
