import { join } from 'node:path';
import { compileString } from 'sass';
import { describe, expect, it } from 'vitest';
import { declarationsOf, outsideReducedMotion, read, reducedMotionBlocks } from './css-test-helpers';

// No entry draws the ring yet, so a host that includes the mixin is compiled here.
const host = `
@use 'components/progress-ring';

.host {
  @include progress-ring.indeterminate(var(--size), var(--thickness), var(--color), var(--track), var(--duration));
}
`;
const { css } = compileString(host, { loadPaths: [join(import.meta.dirname, '..', 'src', 'styles')] });
const rest = outsideReducedMotion(css);
const moving = reducedMotionBlocks(css).join('\n');
const atRest = declarationsOf(rest, '.host') ?? '';
const inMotion = declarationsOf(moving, '.host') ?? '';
const forced = rest.split('@media (forced-colors: active)')[1] ?? '';

describe('progress ring drawing', () => {
  it('draws one empty element of the given size as a ring of the given thickness', () => {
    expect(atRest).toContain('box-sizing: border-box');
    expect(atRest).toContain('display: inline-block');
    expect(atRest).toContain('flex-shrink: 0');
    expect(atRest).toContain('inline-size: var(--size)');
    expect(atRest).toContain('block-size: var(--size)');
    expect(atRest).toContain('border-radius: 50%');
    expect(atRest).toContain('--_ring: calc(100% - var(--thickness))');
    expect(atRest).toContain(
      'mask: radial-gradient(farthest-side, transparent var(--_ring), rgb(from var(--track) r g b/1) ' +
        'calc(var(--_ring) + 0.5px))',
    );
    expect(atRest).toContain('background-image: conic-gradient(var(--color) var(--_ring-arc), var(--track) 0)');
  });

  it('restates the native hidden with display none', () => {
    expect(declarationsOf(css, '.host[hidden]')).toContain('display: none');
  });

  it('keeps the ring in system colors under forced colors', () => {
    const ring = declarationsOf(forced, '.host') ?? '';
    expect(ring).toContain('forced-color-adjust: none');
    expect(ring).toContain('background-image: conic-gradient(Highlight var(--_ring-arc), Canvas 0)');
  });
});

describe('progress ring motion', () => {
  it('turns until loading ends, only for a user who has not asked for reduced motion', () => {
    expect(inMotion).toContain('--_ring-arc: 25%');
    expect(inMotion).toContain('animation-name: cck-progress-turn, cck-progress-ring-fade-in');
    expect(inMotion).toContain('animation-duration: var(--duration), 150ms');
    expect(inMotion).toContain('animation-iteration-count: infinite, 1');
    expect(inMotion).toContain('animation-timing-function: linear, cubic-bezier(0.4, 0, 0.2, 1)');
    expect(rest).not.toContain('cck-progress-turn');
    expect(rest).not.toContain('infinite');
  });

  it('rests as the full ring without motion', () => {
    expect(atRest).toContain('--_ring-arc: 100%');
  });

  it('shows only after 200ms: at once without motion, with a fade otherwise', () => {
    expect(atRest).toContain('animation-name: cck-progress-ring-fade-in');
    expect(atRest).toContain('animation-duration: 0s');
    expect(atRest).toContain('animation-delay: 200ms');
    expect(atRest).toContain('animation-fill-mode: backwards');
    expect(inMotion).toContain('animation-delay: 0s, 200ms');
  });

  it('takes another delay from the caller', () => {
    const later = compileString(host.replace('var(--duration)', 'var(--duration), $delay: var(--delay)'), {
      loadPaths: [join(import.meta.dirname, '..', 'src', 'styles')],
    }).css;
    expect(declarationsOf(outsideReducedMotion(later), '.host')).toContain('animation-delay: var(--delay)');
    expect(reducedMotionBlocks(later).join('\n')).toContain('animation-delay: 0s, var(--delay)');
  });
});

describe.each(['styles.css', 'components/progress.css'])('progress ring keyframes in dist/%s', (name) => {
  const sheet = read('dist', name);

  it.each(['cck-progress-turn', 'cck-progress-ring-fade-in'])('holds @keyframes %s once', (keyframes) => {
    expect(sheet.split(`@keyframes ${keyframes} {`)).toHaveLength(2);
  });

  it('keeps the turn inside the reduced motion query and the fade-in outside it', () => {
    expect(outsideReducedMotion(sheet)).not.toContain('@keyframes cck-progress-turn');
    expect(outsideReducedMotion(sheet)).toContain('@keyframes cck-progress-ring-fade-in');
  });
});
