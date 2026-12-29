/**
 * Every lint exception of the repo. An exception is never a disable comment: it is an entry here with its files, the
 * rules it turns off and a one-line reason.
 * Listed last in eslint.config.mjs, so an entry wins over the rule it turns off.
 */
const EXCEPTIONS = [
  {
    files: ['packages/angular/core/src/listen-last.ts'],
    rules: ['no-restricted-properties'],
    reason:
      'listenLast runs an overlay trigger or Close activation after the consumer listeners so their preventDefault vetoes it; listenFirst runs a disabled link click guard before them (RouterLink). Host listeners can do neither.',
  },
  {
    files: ['packages/angular/core/src/overlay-layer.ts'],
    rules: ['no-restricted-properties'],
    reason:
      'An open overlay renders what is waiting before any listener of the document hears a key. That needs a capture listener on the window, only while it is open; a host listener cannot capture.',
  },
  {
    files: ['packages/angular/button/tests/button-anchor.test.ts', 'packages/angular/button/tests/button-rtl.test.ts'],
    rules: ['no-restricted-properties'],
    reason: 'The test registers a consumer click listener on the host element, as a consumer would.',
  },
  {
    files: ['packages/angular/chip-list/tests/chip-list-suggestions.test.ts'],
    rules: ['no-restricted-properties'],
    reason:
      'Criterion 19 rows 15 and 16 need a capture keydown listener on the list root that prevents Enter before the text box sees it; a template listener cannot capture.',
  },
  {
    files: ['packages/themes/cocokits/angular/tests/button-theme.test.ts'],
    rules: ['no-restricted-syntax'],
    reason: 'Asserts the public class name; a theme layer cannot import the machine anatomy (layer rules).',
  },
  {
    files: ['packages/themes/cocokits/angular/tests/ssr.test.ts'],
    rules: ['@typescript-eslint/no-extraneous-class'],
    reason: 'A template-only test component: the decorator is its only content.',
  },
  {
    files: [
      'packages/vue/src/accordion/AccordionRoot.vue',
      'packages/themes/cocokits/vue/src/AccordionRoot.vue',
      'packages/vue/src/tree/TreeRoot.vue',
      'packages/themes/cocokits/vue/src/TreeRoot.vue',
    ],
    rules: ['@typescript-eslint/no-unnecessary-type-arguments'],
    reason:
      'In a generic SFC the rule reads the type parameter (K, T) as its constraint, which equals the default, and reports <K> or <T>; dropping it makes the slot type lose the item type (spec B1, AccordionRoot generic on type; D27, TreeRoot slot nodes).',
  },
  {
    files: ['packages/utils/tests/has-accessible-name.test.ts'],
    rules: ['@typescript-eslint/no-implied-eval', '@typescript-eslint/no-unsafe-call'],
    reason:
      'Some rows of the case file set their element up with a code string, so the Chromium check in apps/docs-e2e runs the same row; the test runs that code with new Function.',
  },
];

/** Files ESLint does not read at all, each with its reason. */
const IGNORED = [
  {
    files: ['tools/workspace-plugin/test-fixtures/**'],
    reason: 'Fixtures of the cycle check: deliberate cycles and .vue imports.',
  },
];

/** @param {{ rootDir: string }} options */
export function createExceptionsConfig({ rootDir }) {
  return [
    ...IGNORED.map(({ files, reason }) => ({ name: `cocokits/ignored: ${reason}`, basePath: rootDir, ignores: files })),
    ...EXCEPTIONS.map(({ files, rules, reason }) => ({
      name: `cocokits/exception: ${reason}`,
      basePath: rootDir,
      files,
      rules: Object.fromEntries(rules.map((rule) => [rule, 'off'])),
    })),
  ];
}
