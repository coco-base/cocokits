import { describe, expect, it } from 'vitest';
import * as entry from '../index';

describe('@cocokits/angular/message-dialog', () => {
  it('exports the service, the three directives, the imports helper and the config, and nothing else at run time', () => {
    expect(Object.keys(entry).sort()).toEqual([
      'CCK_MESSAGE_DIALOG_CONFIG',
      'CckAlertDialog',
      'CckConfirmDialog',
      'CckMessageDialog',
      'CckMessageDialogImports',
      'CckPromptDialog',
      'provideCckMessageDialogConfig',
    ]);
    expect(entry.CckMessageDialogImports).toEqual([
      entry.CckAlertDialog,
      entry.CckConfirmDialog,
      entry.CckPromptDialog,
    ]);
  });
});
