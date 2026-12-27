// A tool whose name providers refuse, such as `al.exposure.get`: the request offers it under a name they take, and
// the call the account asks for runs the tool under its own name.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runConversation } from '../toolLoop.ts';
import type { ToolSource } from '../types.ts';
import { webSession } from './openAiCompatibleSession.ts';
import type { HttpFetch } from './openAiCompatibleSession.ts';
import { ToolNames } from './openAiWire.ts';

const sse = (events: unknown[]): Response => new Response(
  events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join('') + 'data: [DONE]\n\n',
  { headers: { 'content-type': 'text/event-stream' } },
);

test('a tool name with a dot is offered, called and answered under a name providers take', async () => {
  const bodies: Record<string, unknown>[] = [];
  const replies = [
    sse([{
      choices: [{
        delta: { tool_calls: [{ index: 0, id: 'c1', function: { name: 'al_exposure_get', arguments: '{}' } }] },
        finish_reason: 'tool_calls',
      }],
    }]),
    sse([{ choices: [{ delta: { content: 'Done.' }, finish_reason: 'stop' }] }]),
  ];
  const fetch: HttpFetch = async (_url, init) => {
    bodies.push(JSON.parse(String(init.body)));
    return replies.shift()!;
  };
  const called: string[] = [];
  const tools: ToolSource = {
    listTools: async () => [{ name: 'al.exposure.get', description: 'Exposure', inputSchema: { type: 'object' } }],
    callTool: async (name) => {
      called.push(name);
      return 'ok';
    },
  };
  const session = webSession({
    providerId: 'openrouter', providerName: 'OpenRouter', model: 'anthropic/claude',
    endpoint: 'https://openrouter.test/v1', credential: async () => ({ account: 'openrouter', key: 'k' }),
    renew: async () => null, onRefused: () => undefined, fetch,
  });
  const messages = [{ role: 'user' as const, content: 'Who supplies Nvidia?' }];
  const added = await runConversation({ session, tools, messages });
  const offered = (bodies[0].tools as { function: { name: string } }[]).map((tool) => tool.function.name);
  assert.deepEqual(offered, ['al_exposure_get']);
  assert.deepEqual(called, ['al.exposure.get']);
  assert.deepEqual(added[0], {
    role: 'assistant', content: '', toolCalls: [{ id: 'c1', name: 'al.exposure.get', arguments: {} }],
  });
  const history = bodies[1].messages as { tool_calls?: { function: { name: string } }[] }[];
  assert.equal(history.find((message) => message.tool_calls)?.tool_calls?.[0].function.name, 'al_exposure_get');
});

test('names providers take stay as they are, and names that read alike stay apart', () => {
  const names = new ToolNames(['a.b', 'a_b', 'a:b', 'plain-name_1']);
  assert.equal(names.toWire('a_b'), 'a_b');
  assert.equal(names.toWire('plain-name_1'), 'plain-name_1');
  assert.deepEqual(new Set(['a.b', 'a:b', 'a_b'].map((name) => names.toWire(name))).size, 3);
  for (const name of ['a.b', 'a_b', 'a:b']) {
    assert.equal(names.toReal(names.toWire(name)), name);
    assert.match(names.toWire(name), /^[A-Za-z0-9_-]{1,128}$/);
  }
  const long = `${'x'.repeat(200)}.y`;
  assert.equal(new ToolNames([long]).toWire(long).length <= 128, true);
});
