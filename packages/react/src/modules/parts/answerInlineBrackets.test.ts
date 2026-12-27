// A bare address ends where a Chinese or Japanese bracket or quote stands, which these languages write with no space
// around it, as it already ends before their full stop and comma (#1531).

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inlineRuns } from './answerInline.ts';

const hrefOf = (text: string): string | undefined => {
  const link = inlineRuns(text).find((run) => run.kind === 'link');
  return link?.kind === 'link' ? link.href : undefined;
};

test('an address ends before a closing bracket or quote of Chinese and Japanese, and the rest stays text', () => {
  for (const text of ['见（https://example.com/a）说明', '《https://example.com/a》', '打开https://example.com/a（官网）',
    '「https://example.com/a」です', '【https://example.com/a】', '“https://example.com/a”后',
    '『https://example.com/a』']) {
    assert.equal(hrefOf(text), 'https://example.com/a', text);
  }
  const runs = inlineRuns('见（https://example.com/a）说明');
  assert.deepEqual(runs.at(-1), { kind: 'text', text: '）说明' });
});

test('an address with its own parentheses and a path in Latin letters is kept whole', () => {
  const planet = 'https://en.wikipedia.org/wiki/Mercury_(planet)';
  assert.equal(hrefOf(`see ${planet} now`), planet);
  assert.equal(hrefOf('https://example.com/a/b-c_d?x=1&y=2'), 'https://example.com/a/b-c_d?x=1&y=2');
});
