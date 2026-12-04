// Catches Tools destinations implemented as a conversation side panel or destructive navigation.
import assert from 'node:assert/strict';
import { chatCase, detail, until } from './lib.mjs';
const names = ['Team map', 'Tasks', 'Routines', 'Skills & MCP', 'Changes'];
const group = { in: { role: 'region', name: 'Tools' } };
const width = chatCase('tools-pages-use-main-content', 'tools R1, R3: all five destinations replace the conversation with full available main content, not a bot side panel', 'Tools opens a narrow overlay, wrong page or leaves the bot panel mounted', 'otools', ['tools baseline'], async (kit, w, { bot, sid }, ev) => {
  const before = await detail(kit, bot, sid);
  const tools = await w.read('button', 'Tools'); if (!tools.states.expanded) await w.click('button', 'Tools');
  ev.steps.pages = [];
  for (const name of names) {
    await w.click('button', name, group); await until(`heading ${name}`, async () => (await w.tree()).some((n) => n.role === 'heading' && n.name === name)); await w.ready();
    assert.equal((await w.tree()).filter((n) => n.role === 'main' && n.name === name).length, 1, 'one named Tools main landmark');
    const page = await w.read('main', name); const sidebar = await w.read('tree', 'Bots and threads'); const inner = await w.eval('innerWidth');
    ev.steps.pages.push({ name, rect: page.box, sidebar: sidebar.box, inner });
    assert.ok(page.box.w > inner / 2, `${name} is a main page, not a narrow panel`);
    assert.ok(Math.abs(page.box.x + page.box.w - inner) <= 2, `${name} uses the full right edge`);
    assert.ok(page.box.x <= sidebar.box.x + sidebar.box.w + 24, `${name} starts beside sidebar`);
    await w.waitFor('complementary', `Bot panel ${bot}`, { gone: true, timeout: 1000 });
  }
  assert.deepEqual((await detail(kit, bot, sid)).messages, before.messages, 'navigation does not send or rewrite chat');
});
// Catches Tools collapse navigating away or hiding Settings/stranding the user.
const collapse = chatCase('tools-collapse-keeps-page-and-bot-return', 'tools R2, R3: collapsing Tools keeps its current page and Settings available; reopening allows navigation and bot selection returns to chat without sending', 'collapse navigates, removes Settings or changes session data', 'otoolnav', ['return baseline'], async (kit, w, { bot, sid }, ev) => {
  const before = await detail(kit, bot, sid); const tools = await w.read('button', 'Tools'); if (!tools.states.expanded) await w.click('button', 'Tools');
  await w.click('button', 'Team map', group); await w.waitFor('heading', 'Team map');
  await w.click('button', 'Tools'); await w.waitFor('button', 'Tools', { state: 'expanded=false' }); await w.waitFor('heading', 'Team map'); await w.waitFor('button', 'Settings');
  await w.click('button', 'Tools'); await w.waitFor('button', 'Changes', group);
  await w.click('treeitem', `Bot ${bot}`); await w.waitFor('region', `Conversation ${bot}/${sid}`);
  ev.steps.after = await detail(kit, bot, sid); assert.deepEqual(ev.steps.after.messages, before.messages); assert.equal(ev.steps.after.session.id, sid);
});
export default { section: 'tools', cases: [width, collapse] };
