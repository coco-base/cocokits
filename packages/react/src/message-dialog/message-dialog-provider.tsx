'use client';

import { getMessageDialogAnswer } from '@cocokits/machines/message-dialog';
import { createContext, useCallback, useContext, useMemo, useState, type ReactElement } from 'react';
import { PromptControl } from './message-dialog-field';
import { MessageDialogView, type MessageDialogViewOptions } from './message-dialog-view';
import type {
  AlertDialogOptions,
  ConfirmDialogOptions,
  MessageDialogApi,
  MessageDialogOpener,
  MessageDialogProviderProps,
  MessageDialogScope,
  MessageDialogType,
  PromptDialogOptions,
} from './message-dialog.types';

/** One open call: its dialog stays in the provider's list until it has closed and answered. */
interface Call {
  readonly id: number;
  readonly type: MessageDialogType;
  readonly options: MessageDialogViewOptions;
  readonly scope: MessageDialogScope | undefined;
  readonly resolve: (result: unknown) => void;
}

const OpenerContext = createContext<MessageDialogOpener | null>(null);

function CallView({ call, onDone }: { readonly call: Call; readonly onDone: (id: number) => void }): ReactElement {
  const [open, setOpen] = useState(true);
  const Scope = call.scope;
  const view = (
    <MessageDialogView
      type={call.type}
      options={call.options}
      control={PromptControl}
      open={open}
      onOpenChange={() => {
        setOpen(false);
      }}
      onClosed={(result) => {
        call.resolve(result);
        onDone(call.id);
      }}
    />
  );
  return Scope ? <Scope>{view}</Scope> : view;
}

/**
 * Lets the code below it open an Alert, a Confirm and a Prompt with `useMessageDialog()`. Place it once, near the root
 * of the app. It renders its children and the dialogs that are open, and keeps no state outside the component, so a
 * server render does not share calls.
 *
 * @remarks
 * The config of the dialogs and the theme are read at the provider, not at the component that calls the hook. That is
 * the `MessageDialogConfigProvider` and the app-wide `messageDialog` key.
 *
 * A call on the server opens nothing and answers as a dialog closed without an answer.
 *
 * @example
 * <MessageDialogProvider>
 *   <App />
 * </MessageDialogProvider>
 * @cckPart provider
 * @cckSemantic none
 * @cckParity The provider is placed once in the app; it has no counterpart in a framework that injects a service.
 * @param props - The subtree.
 * @returns The children and the open dialogs.
 */
export function MessageDialogProvider({ children }: MessageDialogProviderProps): ReactElement {
  const [calls, setCalls] = useState<readonly Call[]>([]);
  const [opener] = useState<MessageDialogOpener>(() => {
    // The ids of this provider's calls: the keys of its dialogs.
    let nextId = 0;
    return ((type: MessageDialogType, options: MessageDialogViewOptions, scope?: MessageDialogScope) =>
      new Promise<unknown>((resolve) => {
        // Nothing opens on the server.
        if (typeof document === 'undefined') {
          resolve(getMessageDialogAnswer(type, 'unanswered'));
          return;
        }
        const id = nextId++;
        setCalls((previous) => [...previous, { id, type, options, scope, resolve }]);
      })) as MessageDialogOpener;
  });
  const done = useCallback((id: number) => {
    setCalls((previous) => previous.filter((call) => call.id !== id));
  }, []);
  return (
    <OpenerContext value={opener}>
      {children}
      {calls.map((call) => (
        <CallView key={call.id} call={call} onDone={done} />
      ))}
    </OpenerContext>
  );
}

/**
 * Opens one dialog by its type, in an optional scope: a component the dialog of that call renders inside. It is what
 * `useMessageDialog()` calls, and the theme layer calls it with a scope to give one call its theme options.
 *
 * @internal
 * @returns The opener; it keeps its identity.
 */
export function useMessageDialogOpener(): MessageDialogOpener {
  const opener = useContext(OpenerContext);
  if (!opener) throw new Error('CocoKits: useMessageDialog needs a MessageDialogProvider above it.');
  return opener;
}

/**
 * The functions that open a message dialog from code: `alert`, `confirm` and `prompt`. Each returns a Promise that
 * resolves when the user has answered and the dialog has closed. It needs a `MessageDialogProvider` above the
 * component, and the returned object keeps its identity.
 *
 * | Dialog | Confirm | Cancel, Close, Escape | Closed without an answer |
 * |---|---|---|---|
 * | `alert` | nothing | nothing | nothing |
 * | `confirm` | `true` | `false` | `false` |
 * | `prompt` | the value | `undefined` | `undefined` |
 *
 * @example
 * const dialogs = useMessageDialog();
 * const role = await dialogs.prompt({ title: 'Change role', field: { type: 'select', label: 'Role', options: roles } });
 * @returns The three functions.
 */
export function useMessageDialog(): MessageDialogApi {
  const open = useMessageDialogOpener();
  return useMemo<MessageDialogApi>(
    () => ({
      alert: (options: AlertDialogOptions) => open('alert', options),
      confirm: (options: ConfirmDialogOptions) => open('confirm', options),
      prompt: <F extends PromptDialogOptions['field']>(options: PromptDialogOptions<F>) => open('prompt', options),
    }),
    [open],
  );
}
