import {
  AlertActions,
  AlertContent,
  AlertDescription,
  AlertIcon,
  AlertRoot,
  AlertTitle,
  type AlertPart,
} from './alert-parts';
import type {
  AlertActionsProps,
  AlertContentProps,
  AlertDescriptionProps,
  AlertIconProps,
  AlertRootProps,
  AlertTitleProps,
} from './alert.types';

/** The shape of the {@link Alert} namespace. */
interface AlertNamespace {
  readonly Root: AlertPart<AlertRootProps>;
  readonly Icon: AlertPart<AlertIconProps>;
  readonly Content: AlertPart<AlertContentProps>;
  readonly Title: AlertPart<AlertTitleProps>;
  readonly Description: AlertPart<AlertDescriptionProps>;
  readonly Actions: AlertPart<AlertActionsProps>;
}

/**
 * The Alert parts as a namespace: `Alert.Root`, `Alert.Icon`, `Alert.Content`, `Alert.Title`, `Alert.Description`
 * and `Alert.Actions`. A static message box inside the page.
 */
export const Alert: AlertNamespace = {
  Root: AlertRoot,
  Icon: AlertIcon,
  Content: AlertContent,
  Title: AlertTitle,
  Description: AlertDescription,
  Actions: AlertActions,
};
