// @vitest-environment node
import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AlertDialog, ConfirmDialog, MessageDialogProvider, PromptDialog, useMessageDialog } from '../index';

describe('The message dialogs on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders the provider with its children only', () => {
    const html = renderToString(
      <MessageDialogProvider>
        <p>app</p>
      </MessageDialogProvider>,
    );
    expect(html).toBe('<p>app</p>');
  });

  it('renders nothing for a template form, open or closed', () => {
    const html = renderToString(
      <>
        <AlertDialog defaultOpen title="T" description="D" />
        <ConfirmDialog open title="T" description="D" />
        <PromptDialog defaultOpen title="T" field={{ type: 'input', label: 'L' }} />
      </>,
    );
    expect(html).toBe('');
  });

  it('answers a call on the server as closed without an answer, and renders no dialog', async () => {
    const answers: Promise<boolean>[] = [];
    function Ask({ report }: { readonly report: (answer: Promise<boolean>) => void }): null {
      report(useMessageDialog().confirm({ title: 'T', description: 'D' }));
      return null;
    }
    const html = renderToString(
      <MessageDialogProvider>
        <Ask report={(answer) => answers.push(answer)} />
      </MessageDialogProvider>,
    );
    expect(html).toBe('');
    expect(await Promise.all(answers)).toEqual([false]);
  });
});
