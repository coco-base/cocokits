import { CckToggleGroup } from './toggle-group';

export { CckToggleGroup } from './toggle-group';
export type {
  CckToggleGroupRegistration,
  ToggleGroupChangeDetails,
  ToggleGroupChangeReason,
  ToggleGroupOrientation,
} from './toggle-group';
export { CCK_TOGGLE_GROUP_CONFIG, provideCckToggleGroupConfig } from './toggle-group-config';
export type { CckToggleGroupConfig } from './toggle-group-config';

/**
 * Everything you need to write a Toggle group in a template. Add it to the `imports` of your component. Add `CckToggleImports` for the Toggles too.
 * @example
 * imports: [CckToggleGroupImports, CckToggleImports]
 */
export const CckToggleGroupImports = [CckToggleGroup] as const;
