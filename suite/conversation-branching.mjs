// Fork is an observed API/files effect first; the screen must then open the new UUID.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chatCase, detail, treeState, until } from './lib.mjs';
const cases = [false, true].map((returnToSource) => chatCase(`conversation-branching-fork-${returnToSource ? 'original-link' : 'creates-session'}`, `conversation-branching R1 to R4, R6, R7: Fork creates one independent session without a model call or source change${returnToSource ? ', and Original session returns to the source UUID' : ' and opens that exact branch with its origin notice'}`, 'fork only changes UI, duplicates sessions, changes source, calls model or opens wrong UUID', returnToSource ? 'oforklink' : 'ofork', ['first branch turn', 'second branch turn'], async (kit, w, { bot, sid, messages }, ev) => {
  const reply = messages.find((m) => m.role === 'assistant'); const meta = join(kit.home, 'bots', bot, 'sessions', `${sid}.json`);
  const bytes = readFileSync(meta, 'utf8'), files = treeState(join(kit.home, 'bots', bot, 'sessions', sid));
  const before = await detail(kit, bot, sid); const calls = (await kit.mock.requests()).length;
  const list = async () => { const r = await kit.api('GET', `/bots/${bot}/sessions`); assert.equal(r.status, 200); return r.json.sessions; };
  const ids = (await list()).map((s) => s.id);
  await w.click('button', 'Fork', { in: { role: 'region', name: `Message ${reply.entry}` } });
  const added = await until('one new fork session', async () => { const xs = (await list()).filter((s) => !ids.includes(s.id)); return xs.length ? xs : null; });
  assert.equal(added.length, 1, 'one activation makes one session'); const branch = await detail(kit, bot, added[0].id); ev.steps.branch = branch.session;
  assert.equal(branch.session.origin, 'fork'); assert.equal(branch.session.forked_from.session, sid); assert.equal(branch.session.forked_from.entry, reply.entry);
  assert.equal(branch.session.title, `${before.session.title} (fork)`);
  const cut = messages.findIndex((m) => m.entry === reply.entry);
  assert.deepEqual(branch.messages.map((m) => [m.role, m.text]), messages.slice(0, cut + 1).map((m) => [m.role, m.text]), 'branch is a native cut at the chosen reply');
  assert.equal(readFileSync(meta, 'utf8'), bytes, 'source metadata unchanged'); assert.deepEqual(treeState(join(kit.home, 'bots', bot, 'sessions', sid)), files, 'source files unchanged');
  assert.deepEqual((await detail(kit, bot, sid)).messages, before.messages); assert.equal((await kit.mock.requests()).length, calls, 'fork makes no model call');
  await w.waitFor('region', `Conversation ${bot}/${added[0].id}`); await w.waitFor('status', 'Forked from');
  const notice = await w.read('status', 'Forked from'); assert.ok(notice.text.includes('Both continue independently.'));
  if (returnToSource) { await w.click('link', 'Original session', { in: { role: 'status', name: 'Forked from' } }); await w.waitFor('region', `Conversation ${bot}/${sid}`); }
}));
export default { section: 'conversation-branching', cases };
