import { defineThemeConfig, type ThemeConfig } from '@cocokits/shared';

/** A small theme config with the two Skeleton options of the cocokits theme. */
export const testThemeConfig: ThemeConfig = defineThemeConfig({
  name: 'test',
  components: {
    skeleton: {
      shape: { attrName: 'shape', values: ['text', 'rectangle', 'circle'], default: 'text' },
      animation: { attrName: 'animation', values: ['pulse', 'wave', 'none'], default: 'pulse' },
    },
  },
});

export { mountView, pick, view } from '../../internal/tests/mount-helpers';
