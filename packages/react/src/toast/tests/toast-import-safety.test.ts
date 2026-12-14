// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('@cocokits/react/toast import safety', () => {
  it('imports in plain Node, without window or document, and exports the namespace and the parts', async () => {
    expect(typeof document).toBe('undefined');
    const entry = await import('../index');
    expect(Object.keys(entry).sort()).toEqual([
      'Toast',
      'ToastAction',
      'ToastClose',
      'ToastConfigProvider',
      'ToastDescription',
      'ToastIcon',
      'ToastProvider',
      'ToastRoot',
      'ToastTitle',
      'ToastViewport',
      'createToastManager',
      'useToastManager',
    ]);
    expect(entry.Toast.Provider).toBe(entry.ToastProvider);
    expect(entry.Toast.Viewport).toBe(entry.ToastViewport);
    expect(entry.Toast.Root).toBe(entry.ToastRoot);
    expect(entry.Toast.Icon).toBe(entry.ToastIcon);
    expect(entry.Toast.Title).toBe(entry.ToastTitle);
    expect(entry.Toast.Description).toBe(entry.ToastDescription);
    expect(entry.Toast.Action).toBe(entry.ToastAction);
    expect(entry.Toast.Close).toBe(entry.ToastClose);
    expect(entry.Toast.useToastManager).toBe(entry.useToastManager);
    expect(entry.Toast.createToastManager).toBe(entry.createToastManager);
    expect(
      [
        entry.ToastProvider,
        entry.ToastViewport,
        entry.ToastRoot,
        entry.ToastIcon,
        entry.ToastTitle,
        entry.ToastDescription,
        entry.ToastAction,
        entry.ToastClose,
      ].map((part) => part.displayName),
    ).toEqual([
      'Toast.Provider',
      'Toast.Viewport',
      'Toast.Root',
      'Toast.Icon',
      'Toast.Title',
      'Toast.Description',
      'Toast.Action',
      'Toast.Close',
    ]);
  });
});
