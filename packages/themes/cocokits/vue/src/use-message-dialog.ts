import { defineComponent, type Component } from 'vue';
import { useMessageDialogOpener } from '@cocokits/vue/message-dialog';
import { provideThemeOptions } from '@cocokits/vue-core';
import type { MessageDialogApi, MessageDialogTone } from './message-dialog.types';

/** One scope per `tone` value: the identity is stable, so an open dialog is not remounted. */
const scopes = new Map<MessageDialogTone | null, Component>();

function scopeOf(tone: MessageDialogTone | null): Component {
  let scope = scopes.get(tone);
  if (!scope) {
    scope = defineComponent({
      name: `MessageDialogTone(${tone ?? 'none'})`,
      setup(_, { slots }) {
        provideThemeOptions('message-dialog', () => ({ tone }));
        return () => slots.default?.();
      },
    });
    scopes.set(tone, scope);
  }
  return scope;
}

type Call = (type: string, options: unknown, scope?: Component) => Promise<unknown>;

/**
 * The functions that open a message dialog from code, with the cocokits `tone`. Each is one call of the base
 * `useMessageDialog()` and adds the option to that call only: a call without `tone` takes the `ThemeProvider`
 * override, then the default; `null` removes the attribute. It needs the base `MessageDialogProvider` above the
 * calling component, and the returned object keeps its identity. Call it in `setup`. The base composable keeps
 * working below the same provider.
 *
 * @example
 * const dialogs = useMessageDialog();
 * if (await dialogs.confirm({ title: 'Delete project?', description: name, confirmText: 'Delete', tone: 'danger' })) remove();
 * @returns The three functions.
 * @throws When there is no `MessageDialogProvider` above the calling component.
 */
export function useMessageDialog(): MessageDialogApi {
  const open = useMessageDialogOpener() as unknown as Call;
  const call = (type: string, { tone, ...options }: { tone?: MessageDialogTone | null }): Promise<never> =>
    open(type, options, tone === undefined ? undefined : scopeOf(tone)) as Promise<never>;
  return {
    alert: (options) => call('alert', options),
    confirm: (options) => call('confirm', options),
    prompt: (options) => call('prompt', options),
  };
}
