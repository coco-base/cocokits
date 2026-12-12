import { onMounted, watch, type ComputedRef } from 'vue';
import { isDevelopment } from '@cocokits/vue-core';

/**
 * Development only: logs the warnings of the marks once for each text, after mount (never on the server).
 * Call it in `setup`.
 *
 * @param messages - The warning texts; empty when the marks are fine.
 */
export function useMarkWarnings(messages: ComputedRef<readonly string[]>): void {
  const log = (lines: readonly string[]): void => {
    if (!isDevelopment()) return;
    for (const line of lines) console.warn(line);
  };
  onMounted(() => {
    log(messages.value);
    watch(
      () => messages.value.join('\n'),
      (key) => {
        log(key === '' ? [] : key.split('\n'));
      },
    );
  });
}
