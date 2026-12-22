// @vitest-environment node
import { describe, expect, it } from 'vitest';

describe('react-core import safety', () => {
  it('imports without window or document', async () => {
    expect(typeof document).toBe('undefined');
    const mod = await import('../src/index');
    expect(typeof mod.Portal).toBe('function');
    expect(typeof mod.DirectionProvider).toBe('function');
    expect(typeof mod.useThemeConfig).toBe('function');
    expect(typeof mod.IconProvider).toBe('function');
    expect(typeof mod.useIconRegistry).toBe('function');
    expect(typeof mod.ConfigProvider).toBe('function');
    expect(typeof mod.useLocale).toBe('function');
    expect(typeof mod.createComponentConfig).toBe('function');
    expect(typeof mod.useItemThemeAttrs).toBe('function');
    expect(typeof mod.useAsyncData).toBe('function');
    expect(typeof mod.useLoadingAnnouncer).toBe('function');
    expect(typeof mod.isEmptyNode).toBe('function');
    expect(typeof mod.useVirtualScroll).toBe('function');
  });
});
