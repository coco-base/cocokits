import { CckAlert } from './alert';
import { CckAlertActions } from './alert-actions';
import { CckAlertContent } from './alert-content';
import { CckAlertDescription } from './alert-description';
import { CckAlertIcon } from './alert-icon';
import { CckAlertTitle } from './alert-title';

export { CckAlert, type CckAlertRole } from './alert';
export { CckAlertIcon } from './alert-icon';
export { CckAlertContent } from './alert-content';
export { CckAlertTitle } from './alert-title';
export { CckAlertDescription } from './alert-description';
export { CckAlertActions } from './alert-actions';

/**
 * Everything you need to write an Alert in a template. Add it to the `imports` of your component.
 * @example
 * imports: [CckAlertImports]
 */
export const CckAlertImports = [
  CckAlert,
  CckAlertIcon,
  CckAlertContent,
  CckAlertTitle,
  CckAlertDescription,
  CckAlertActions,
] as const;
