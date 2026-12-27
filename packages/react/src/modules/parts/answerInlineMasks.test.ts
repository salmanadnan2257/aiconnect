import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inlineRuns, type InlineRun } from './answerInline.ts';

const html = (runs: InlineRun[]): string =>
  runs.map((run) => ('runs' in run ? `<${run.kind}>${html(run.runs)}</${run.kind}>` : run.text)).join('');

test('asterisks with a space on the inside open and close nothing, as in two masked card numbers', () => {
  for (const line of ['from **** 4242 to **** 1111 today.', 'Card **** **** **** 4242.', '2 ** 10 and 2 ** 20']) {
    assert.equal(html(inlineRuns(line)), line);
  }
  assert.equal(html(inlineRuns('Card **** 4242 is **active**')), 'Card **** 4242 is <strong>active</strong>');
});
