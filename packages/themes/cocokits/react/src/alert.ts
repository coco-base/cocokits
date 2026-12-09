import { Alert as BaseAlert } from '@cocokits/react/alert';
import { AlertRoot, type AlertRootComponent } from './alert-root';

/** The cocokits {@link Alert} parts: the themed `Root` and the base parts. */
interface AlertNamespace {
  readonly Root: AlertRootComponent;
  readonly Icon: typeof BaseAlert.Icon;
  readonly Content: typeof BaseAlert.Content;
  readonly Title: typeof BaseAlert.Title;
  readonly Description: typeof BaseAlert.Description;
  readonly Actions: typeof BaseAlert.Actions;
}

/**
 * The cocokits Alert as a namespace: the themed `Alert.Root`, which takes `variant`, `color` and `size`, and the
 * base `Alert.Icon`, `Alert.Content`, `Alert.Title`, `Alert.Description` and `Alert.Actions`.
 */
export const Alert: AlertNamespace = {
  Root: AlertRoot,
  Icon: BaseAlert.Icon,
  Content: BaseAlert.Content,
  Title: BaseAlert.Title,
  Description: BaseAlert.Description,
  Actions: BaseAlert.Actions,
};
