// Session titles are metadata, never instruction history. Catches wrong-row writes or saves on Cancel.
import assert from 'node:assert/strict';
import { chatCase, detail, until } from './lib.mjs';
const scope = (bot, sid) => ({ in: { role: 'treeitem', name: `Session ${bot}/${sid}` } });
async function rename(w, bot, sid, title, confirm) {
  assert.equal((await w.tree()).filter((n) => n.role === 'region' && n.name === `Bot ${bot}`).length, 1, 'one named bot action scope');
  const oBot = { in: { role: 'region', name: `Bot ${bot}` } };
  try { await w.read('button', 'Show sessions', oBot); await w.click('button', 'Show sessions', oBot); } catch {}
  await w.waitFor('treeitem', `Session ${bot}/${sid}`);
  await w.hover('treeitem', `Session ${bot}/${sid}`);
  await w.waitFor('button', 'Session actions', scope(bot, sid));
  await w.click('button', 'Session actions', scope(bot, sid)); await w.click('menuitem', 'Rename');
  await w.waitFor('dialog', 'Rename session'); const o = { in: { role: 'dialog', name: 'Rename session' } };
  await w.fill('textbox', 'Title', title, o); await w.click('button', confirm ? 'OK' : 'Cancel', o);
  await w.waitFor('dialog', 'Rename session', { gone: true });
}
const cases = [true, false].map((confirm) => chatCase(`session-organization-rename-${confirm ? 'persists' : 'cancel-preserves'}`, `session-organization R4, R5: ${confirm ? 'Rename changes only the selected session title and the row displays it' : 'Cancel discards a new title and preserves session metadata and transcript'}`, confirm ? 'wrong session renamed, transcript mutated or title not visible' : 'cancel saves a title', confirm ? 'orename' : 'ocancel', ['title baseline'], async (kit, w, { bot, sid }, ev) => {
  const before = await detail(kit, bot, sid); const title = 'An observed title';
  await rename(w, bot, sid, title, confirm);
  const after = confirm ? await until('saved title', async () => { const d = await detail(kit, bot, sid); return d.session.title === title ? d : null; }) : await detail(kit, bot, sid);
  ev.steps = { before: before.session, after: after.session };
  assert.equal(after.session.title, confirm ? title : before.session.title);
  assert.deepEqual(after.messages, before.messages, 'renaming never changes transcript');
  if (!confirm) assert.deepEqual(after.session, before.session, 'Cancel changes no session metadata');
  const row = await w.read('treeitem', `Session ${bot}/${sid}`); assert.ok(row.text.includes(confirm ? title : before.session.title), 'correct persisted title is visible');
}));
export default { section: 'session-organization', cases };
