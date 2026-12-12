import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [vue()],
  // Tests run on the source of internal packages (tsconfig paths), not on their build output.
  resolve: { tsconfigPaths: true },
  test: {
    // Tests run in parallel with other projects; the default 5 s is too tight under that load.
    testTimeout: 15_000,
    // Six small files: a few forks start reliably under load; a full fork pool timed out waiting for workers.
    maxWorkers: 2,
    name: 'vue-core',
    environment: 'node',
    include: ['**/*.test.{ts,tsx}'],
    exclude: ['**/node_modules/**', '**/dist/**'],
    passWithNoTests: false,
  },
});
