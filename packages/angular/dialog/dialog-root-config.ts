import { InjectionToken } from '@angular/core';
import { CckDialogConfig } from './dialog-config';

/** Provided by the container of a service dialog: its root reads no provider, only the values the service resolved. @internal */
export const CCK_DIALOG_SERVICE_ROOT = new InjectionToken<true>('CCK_DIALOG_SERVICE_ROOT');

/** The built-in defaults of a dialog root. @internal */
export const DIALOG_DEFAULTS: CckDialogConfig = Object.assign({}, new CckDialogConfig());
