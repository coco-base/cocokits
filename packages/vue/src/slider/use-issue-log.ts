import { onMounted, watch, type ComputedRef } from 'vue';
import type { SliderIssue } from '@cocokits/machines/slider';
import { isDevelopment } from '@cocokits/vue-core';

/**
 * Development only: logs the problems the machine found, each text once per instance, after mount (never on the
 * server). Call it in `setup`.
 *
 * @param issues - The errors and warnings; empty when everything is fine.
 */
export function useIssueLog(issues: ComputedRef<readonly SliderIssue[]>): void {
  const logged = new Set<string>();
  onMounted(() => {
    if (!isDevelopment()) return;
    watch(
      issues,
      (found) => {
        for (const { level, message } of found) {
          if (logged.has(message)) continue;
          logged.add(message);
          (level === 'error' ? console.error : console.warn)(message);
        }
      },
      { immediate: true },
    );
  });
}
