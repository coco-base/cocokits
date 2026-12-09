import { CckProgress } from './progress';
import { CckProgressLabel } from './progress-label';
import { CckProgressValue } from './progress-value';

export { CckProgress } from './progress';
export { CckProgressLabel } from './progress-label';
export { CckProgressValue } from './progress-value';
export { CCK_PROGRESS_CONFIG, provideCckProgressConfig, type CckProgressConfig } from './progress-config';
export type { ProgressStatus, ProgressValueLabel } from '@cocokits/machines/progress';

/**
 * Everything you need to write a Progress in a template. Add it to the `imports` of your component.
 * @example
 * imports: [CckProgressImports]
 */
export const CckProgressImports = [CckProgress, CckProgressLabel, CckProgressValue] as const;
