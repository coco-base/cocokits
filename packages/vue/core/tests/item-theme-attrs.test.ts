// @vitest-environment node
import { createSSRApp, defineComponent, h } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineAnatomy, defineThemeConfig, type ThemeOptionValues } from '@cocokits/shared';
import { ThemeProvider, useItemThemeAttrs } from '../src/index';

const themeConfig = defineThemeConfig({
  name: 'test',
  components: {
    calendar: {
      dayTone: { attrName: 'day-tone', values: ['holiday'], default: null, partNames: ['day'] },
    },
  },
});

const anatomy = defineAnatomy({
  block: 'calendar',
  parts: {
    root: { name: 'Root', description: 'The host.' },
    day: { name: 'Day', description: 'One day.' },
  },
});

afterEach(() => {
  vi.restoreAllMocks();
});

/** Renders one day per item option set; the probe prints the attributes of each. */
function render(days: readonly ThemeOptionValues[], themed: boolean): Promise<string> {
  const Days = defineComponent({
    setup() {
      const attrsOf = useItemThemeAttrs(anatomy);
      return () => days.map((values) => h('i', attrsOf('day', values)));
    },
  });
  const root = themed ? defineComponent({ setup: () => () => h(ThemeProvider, { themeConfig }, () => h(Days)) }) : Days;
  return renderToString(createSSRApp(root));
}

describe('useItemThemeAttrs', () => {
  it('renders the declared attribute on the item part only', async () => {
    expect(await render([{ dayTone: 'holiday' }], true)).toContain('data-day-tone="holiday"');
  });

  it('renders nothing for an undeclared value and logs one error per value', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const markup = await render([{ dayTone: 'party' }, { dayTone: 'party' }, { dayTone: 'party' }], true);
    expect(markup).not.toContain('data-day-tone');
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]?.[0])).toMatch(/^CocoKits: .*"party".*"dayTone"/);
  });

  it('renders nothing without a theme', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(await render([{ dayTone: 'holiday' }], false)).not.toContain('data-day-tone');
    expect(error).not.toHaveBeenCalled();
  });

  it('renders nothing for a null value', async () => {
    expect(await render([{ dayTone: null }], true)).not.toContain('data-day-tone');
  });
});
