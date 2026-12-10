import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { checkBundle } from './check-bundle.mjs';

const problems = (js, css = '') => checkBundle(js, css).problems;

test('accepts code Chromium 69 can run', () => {
  expect(problems('async()=>{try{await [1].flat()}catch{}}', '.a{display:grid;gap:8px}')).toEqual(
    [],
  );
});

test.each(['a?.b', 'a??b', 'Object.fromEntries([])', 'globalThis.x', '[].at(0)'])(
  'rejects %s',
  (js) => expect(problems(js)).toHaveLength(1),
);

test.each(['.a{display:flex;gap:8px}', '.a{backdrop-filter:blur(2px)}', '.a:focus-visible{top:0}'])(
  'rejects %s',
  (css) => expect(problems('', css)).toHaveLength(1),
);

// It travels inside the JS, out of reach of the build's own check.
test.each(globSync('themes/*/*.css'))('Chromium 69 understands %s', (path) =>
  expect(problems('', readFileSync(path, 'utf8'))).toEqual([]),
);
