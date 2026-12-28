import assert from 'node:assert/strict';
import test from 'node:test';
import { outcomeOf } from './outcomeOf.mjs';

const ok = (text) => ({ status: 200, text });

test('a result that holds nothing reads as empty, however the server writes it', () => {
  for (const text of ['', '  ', '[]', '{}', '{"result":[]}', '{"result": {}}', '{"result":""}', '[ ]']) {
    assert.equal(outcomeOf(ok(text)), 'empty', JSON.stringify(text));
  }
});

test('a result with something in it reads as results', () => {
  for (const text of ['[{"name":"Oak lamp"}]', '{"result":[1]}', '{"result":"found"}', '{"count":0}', 'No events found.',
    '{"result":[],"note":"x"}', '0', '{"result":0}', '{"result":false}']) {
    assert.equal(outcomeOf(ok(text)), 'results', text);
  }
});

test('an empty typed list reads as empty from Python SDK 2.4, which also sends it as a text block', () => {
  const text = '{"content":[[]],"structuredContent":{"result":[]}}';
  assert.equal(outcomeOf(ok(text)), 'empty');
  assert.equal(outcomeOf(ok('{"content":[],"structuredContent":{"result":[]}}')), 'empty');
});

test('a typed list with an item still reads as results from Python SDK 2.4', () => {
  for (const text of ['{"content":[["Oak lamp"]],"structuredContent":{"result":["Oak lamp"]}}',
    '{"content":[[]],"structuredContent":{"result":["Oak lamp"]}}',
    '{"content":[["Oak lamp"]],"structuredContent":{"result":[]}}']) {
    assert.equal(outcomeOf(ok(text)), 'results', text);
  }
});

test('a failed call and a tool error keep their own outcomes', () => {
  assert.equal(outcomeOf({ status: 502, text: '' }), 'failure');
  assert.equal(outcomeOf({ status: 200, error: { code: -32000 }, text: '' }), 'failure');
  assert.equal(outcomeOf({ status: 200, isError: true, text: 'bad input' }), 'error');
});
