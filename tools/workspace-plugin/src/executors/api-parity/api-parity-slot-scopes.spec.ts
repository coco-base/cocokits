import { describe, expect, it } from 'vitest';
import type { ApiDocJson } from '../api-docs-common/types';
import { compareApiDocs } from './compare';

const docOf = (framework: ApiDocJson['framework'], partId: string, fields: string[]): ApiDocJson => ({
  component: 'calendar',
  framework,
  parts: [
    {
      name: 'Part',
      semanticId: partId,
      description: 'Text.',
      props: [],
      events: [],
      methods: [],
      slots: [
        {
          name: 'default',
          semanticId: 'calendar.default',
          type: 'unknown',
          required: false,
          description: 'Text.',
          scope: fields.map((name) => ({ name, type: 'string', description: 'Text.' })),
        },
      ],
    },
  ],
});

const run = (partId: string, angular: string[], react: string[], vue: string[]): string[] =>
  compareApiDocs([docOf('angular', partId, angular), docOf('react', partId, react), docOf('vue', partId, vue)])
    .failures;

describe('compareApiDocs and a slot scope a framework lacks by design', () => {
  it('accepts an Angular Calendar cell trigger slot without a scope', () => {
    expect(run('calendar.cellTrigger', [], ['date'], ['date'])).toEqual([]);
  });

  it('still fails when Angular lacks the scope of another slot', () => {
    expect(run('calendar.heading', [], ['date'], ['date'])).toEqual([
      'calendar.heading slots "calendar.default" scope differs: angular none; react date; vue date',
    ]);
  });

  it('still fails when Vue lacks the scope of the Calendar cell trigger slot', () => {
    expect(run('calendar.cellTrigger', [], ['date'], [])).toEqual([
      'calendar.cellTrigger slots "calendar.default" scope differs: react date; vue none',
    ]);
  });

  it('still compares an Angular scope that the slot does declare', () => {
    expect(run('calendar.cellTrigger', ['day'], ['date'], ['date'])).toEqual([
      'calendar.cellTrigger slots "calendar.default" scope differs: angular day; react date; vue date',
    ]);
  });
});
