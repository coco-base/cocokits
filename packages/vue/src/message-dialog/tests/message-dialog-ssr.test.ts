// @vitest-environment node
import { createSSRApp, defineComponent, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { describe, expect, it } from 'vitest';
import { AlertDialog, ConfirmDialog, MessageDialogProvider, PromptDialog, useMessageDialog } from '../index';

const strip = (html: string): string => html.replaceAll(/<!--.*?-->/g, '');

describe('The message dialogs on the server', () => {
  it('has no window or document, so the render proves no DOM access', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('renders the provider with its children only', async () => {
    const html = await renderToString(
      createSSRApp({ render: () => h(MessageDialogProvider, null, () => h('p', 'app')) }),
    );
    expect(strip(html)).toBe('<p>app</p>');
  });

  it('renders nothing for a template form, open or closed', async () => {
    const html = await renderToString(
      createSSRApp({
        render: () => [
          h(AlertDialog, { defaultOpen: true, title: 'T', description: 'D' }),
          h(ConfirmDialog, { open: true, title: 'T', description: 'D' }),
          h(PromptDialog, { defaultOpen: true, title: 'T', field: { type: 'input', label: 'L' } }),
        ],
      }),
    );
    expect(strip(html)).toBe('');
  });

  it('answers a call on the server as closed without an answer, and renders no dialog', async () => {
    const answers: Promise<boolean>[] = [];
    const Ask = defineComponent({
      setup() {
        answers.push(useMessageDialog().confirm({ title: 'T', description: 'D' }));
        return () => null;
      },
    });
    const html = await renderToString(createSSRApp({ render: () => h(MessageDialogProvider, null, () => h(Ask)) }));
    expect(strip(html)).toBe('');
    expect(await Promise.all(answers)).toEqual([false]);
  });
});
