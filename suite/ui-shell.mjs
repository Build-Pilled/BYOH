
// ui-shell: prescribed window behaviour and native handoff targets, observed on the real app at 1280 x 795. Effect
// first: the seeded session's transcript from the daemon, then the window, found by role and exact accessible name from the
// Controls table. Geometry that has no role or name (the composer box, the transcript, the steps block and result panel) comes from
// the same mapping JSON as the appearance checks (ui-specifications/checks/README.md, Mapping): the descriptor's `uiMap` names the
// file, and the entries with layout `composer`, `transcript`, `toolSteps` and `toolResult` locate those elements. Numbers are CSS px with a 2 px tolerance
// (the layout pack's fixed class). Nothing here judges paint, so a case passes on any look.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chatCase, cliOk, detail, durable, evidencePath, firstEngine, layoutSelector, mapped, mockBot, newSession, openChat, saveJson, seedChat, until, windowStep } from './lib.mjs';

import { editorTargets, withNativeTargets } from '../verify/native-targets.mjs';

const TOL = 2;
const near = (a, b, tol = TOL) => Math.abs(a - b) <= tol;
const lines = (n, word = 'line') => Array.from({ length: n }, (_, i) => `${word} ${i + 1}`).join('\n');
const TOOL = { pi: ['bash', (c) => ({ command: c })], claude: ['Bash', (c) => ({ command: c, description: 'ui-shell tool collapse' })] };
const rect = (m) => ({ x: m.rect.x, y: m.rect.y, w: m.rect.width, h: m.rect.height });

// A bot with one session holding the given turns, then the window on that conversation.
async function seed(kit, bot, title, texts, ev) {
  const engine = firstEngine(kit);
  await mockBot(kit, bot, engine, ev.commands); await cliOk(kit, ['validate'], ev.commands);
  const sid = ev.session = await newSession(kit, bot, title, ev.commands);
  for (const t of texts) await cliOk(kit, ['say', bot, '--session', sid, t], ev.commands, { timeout: 300000 });
  const d = await until('the seeded reply in the session', async () => { const x = await detail(kit, bot, sid); return x.messages.some((m) => m.role === 'assistant') ? x : null; }, { timeout: 120000, every: 500 });
  return { engine, sid, messages: d.messages };
}
async function openConversation(w, bot, sid) {
  await w.viewport();
  await w.waitFor('tree', 'Bots and threads');
  await w.waitFor('treeitem', `Bot ${bot}`);
  await w.click('treeitem', `Bot ${bot}`);
  await w.ready();
  await w.waitFor('region', `Conversation ${bot}/${sid}`);
  await w.waitFor('textbox', 'Message');
}

// Catches: a composer that stays one line however much is typed, one that grows past its cap instead of scrolling, a transcript that
// keeps the old bottom reserve so the last message ends under the taller composer, a scrollbar before the cap, and a Send that
// drifts from the composer's bottom edge.
const growth = { id: 'ui-shell-composer-grows-to-cap-then-scrolls', title: 'ui-shell R1, R8 and the layout behaviours (composer growth): the composer grows with what is typed from a 33 high field in a 57 high composer up to a 240 high field in a 264 high composer, then scrolls inside itself; the transcript keeps its last message above it, Send stays at the bottom edge and idle while empty, and it shrinks back as text is deleted', run: async (kit) => {
  const ev = { catches: 'a fixed one-line composer; no cap; no bottom reserve; an early scrollbar; a drifting Send', commands: [], steps: {} };
  try {
    const bot = 'uigrow';
    const seeded = await seed(kit, bot, 'ui-shell growth', [`MOCK_REPLY\n${lines(40, 'earlier reply line')}`], ev);
        await windowStep(kit, ev, 'ui-shell-composer', async (w) => {
      await openConversation(w, bot, seeded.sid);
      const FIELD = { role: 'textbox', name: 'Message' }, COMPOSER = mapped(kit, 'composer'), TRANSCRIPT = mapped(kit, 'transcript');
      const sample = async (name) => {
        const fm = await w.measure(FIELD); const f = rect(fm); const c = rect(await w.measure(COMPOSER));
        const send = await w.read('button', 'Send'); const tr = await w.measure(TRANSCRIPT);
        // the transcript's bottom reserve: where the content of the scrolled-to-end transcript stops, so no message can end under the composer
        const reserveTop = tr.rect.y + tr.rect.height - parseFloat(tr.geometry.paddingBottom); const inner = await w.eval('innerHeight');
        const s = { name, field: f, fieldScrolls: fm.overflow, composer: c, send: { x: send.box.x, y: send.box.y, w: send.box.w, h: send.box.h, disabled: !!send.states.disabled }, transcript: rect(tr), reserveTop, innerHeight: inner };
        ev.steps[name] = s; await w.shot(evidencePath(kit, `ui-shell-composer-${name}.png`)); return s;
      };
      const rest = await sample('rest');
      assert.ok(near(rest.field.h, 33), `an empty composer's field is ${rest.field.h} high, expected 33`);
      assert.ok(near(rest.composer.h, 57), `an empty composer is ${rest.composer.h} high, expected 57`);
      assert.ok(near(rest.composer.y + rest.composer.h, rest.innerHeight), 'the composer is not docked to the bottom of the window');
      assert.equal(rest.send.disabled, true, 'Send is not idle (disabled) while the draft is empty');
      assert.ok(near(rest.send.w, 32) && near(rest.send.h, 32), `Send is ${rest.send.w} x ${rest.send.h}, expected 32 x 32`);
      assert.ok(near(rest.send.y + rest.send.h, rest.field.y + rest.field.h), 'Send is not bottom-aligned with the field');
      assert.equal(rest.fieldScrolls, false, 'the empty field already scrolls');
      assert.ok(rest.reserveTop <= rest.composer.y + 1, `the transcript's content ends at ${rest.reserveTop}, under the composer that starts at ${rest.composer.y}`);

      await w.fill('textbox', 'Message', 'one line');
      const one = await sample('one-line');
      assert.ok(near(one.field.h, 33) && near(one.composer.h, 57), `one line of text changed the composer to ${one.field.h} / ${one.composer.h}`);
      assert.equal(one.send.disabled, false, 'Send stays idle with text in the draft');

      await w.fill('textbox', 'Message', lines(6));
      const mid = await sample('six-lines');
      assert.ok(mid.field.h > 33 + 20 && mid.field.h < 240 - 20, `six lines make the field ${mid.field.h} high: it must grow, and stay below the 240 cap`);
      assert.ok(near(mid.composer.h, mid.field.h + 24), `the composer is ${mid.composer.h} high around a ${mid.field.h} field, expected the field plus 24`);
      assert.equal(mid.fieldScrolls, false, 'the field scrolls before it reaches its cap');
      assert.ok(near(mid.composer.y + mid.composer.h, mid.innerHeight), 'the composer left the bottom of the window as it grew');
      assert.ok(near(mid.send.y + mid.send.h, rest.send.y + rest.send.h, 1), `Send moved from y ${rest.send.y + rest.send.h} to ${mid.send.y + mid.send.h} while the composer grew`);
      assert.ok(mid.reserveTop <= mid.composer.y + 1, `the transcript's content ends at ${mid.reserveTop}, under the grown composer that starts at ${mid.composer.y}`);

      await w.fill('textbox', 'Message', lines(28));
      const cap = await sample('twenty-eight-lines');
      assert.ok(near(cap.field.h, 240), `28 pasted lines make the field ${cap.field.h} high, expected the 240 cap`);
      assert.ok(near(cap.composer.h, 264), `28 pasted lines make the composer ${cap.composer.h} high, expected 264`);
      assert.equal(cap.fieldScrolls, true, 'the field does not scroll inside itself at the cap');
      assert.ok(cap.reserveTop <= cap.composer.y + 1, `the transcript's content ends at ${cap.reserveTop}, under the capped composer that starts at ${cap.composer.y}`);
      assert.ok(near(cap.send.y + cap.send.h, rest.send.y + rest.send.h, 1), 'Send moved at the cap');

      await w.fill('textbox', 'Message', lines(60));
      const over = await sample('sixty-lines');
      assert.ok(near(over.field.h, 240) && near(over.composer.h, 264), `60 lines make the field ${over.field.h} and the composer ${over.composer.h} high: the cap is 240 / 264`);
      assert.equal(over.fieldScrolls, true, 'the field does not scroll beyond its cap');

      await w.fill('textbox', 'Message', '');
      const back = await sample('emptied');
      assert.ok(near(back.field.h, 33) && near(back.composer.h, 57), `deleting the text left the composer at ${back.field.h} / ${back.composer.h}, expected 33 / 57`);
      assert.equal(back.send.disabled, true, 'Send is not idle again with an empty draft');
      assert.equal(back.fieldScrolls, false, 'the emptied field still scrolls');
    });
  } finally { saveJson(kit, 'ui-shell-composer-grows-to-cap-then-scrolls', ev); }
} };

// Catches: tool steps that show expanded when the reply settles, a Worked group that shows its raw results before it is opened,
// a chip that does not open the step list, a step list that does not push the reply down by its height, and a tool summary that
// does not open its result.
const collapse = { id: 'ui-shell-tool-steps-collapsed-until-clicked', title: 'ui-shell R8 and the layout behaviours (collapsed tool steps): a settled tool-using reply shows its Worked group collapsed with the raw tool output hidden; the Worked button opens the step list and moves the reply down by its height; a tool result button opens that result', run: async (kit) => {
  const ev = { catches: 'tool steps expanded by default; raw output visible while collapsed; a chip or summary that opens nothing; a step list that overlaps the reply', commands: [], steps: {} };
  try {
    const bot = 'uitool'; const engine = firstEngine(kit); const [tool, args] = TOOL[engine];
    // the raw result's second line is computed, so the text 42xRAW is in the tool output only: not in the arguments and not in the reply
    const cmd = "printf 'head\\n%sxRAW\\n' \"$((6*7))\"";
    const seeded = await seed(kit, bot, 'ui-shell tools', [`MOCK_TOOL ${tool} ${JSON.stringify(args(cmd))}`], ev);
    const reply = seeded.messages.at(-1); ev.reply = { entry: reply.entry, text: reply.text };
    assert.ok(reply.text.includes('head') && !reply.text.includes('42xRAW'), `the settled reply is ${JSON.stringify(reply.text)}: the tool did not run or the raw output leaked into the reply`);
    await windowStep(kit, ev, 'ui-shell-tools', async (w) => {
      await openConversation(w, bot, seeded.sid);
      const shown = (text) => w.eval(`document.body.innerText.includes(${JSON.stringify(text)})`);
      const WORKED = /^Worked \d+$/, RESULT = /^Tool result \d+$/;
      const chip = await w.waitFor('button', WORKED);
      await w.waitFor('region', `Message ${reply.entry}`);
      assert.equal(!!chip.states.expanded, false, `the Worked group is expanded when the reply settles (${chip.name})`);
      await w.waitFor('button', RESULT, { gone: true, timeout: 3000 }).catch(() => { throw new Error('tool result buttons are shown while the Worked group is collapsed'); });
      assert.equal(await shown('42xRAW'), false, 'raw tool output is visible while the Worked group is collapsed');
      const before = (await w.read('region', `Message ${reply.entry}`)).box; ev.steps.collapsed = { chip: chip.name, replyY: before.y };
      await w.shot(evidencePath(kit, 'ui-shell-tools-collapsed.png'));

      await w.click('button', WORKED);
      await w.waitFor('button', WORKED, { state: 'expanded=true', timeout: 5000 });
      const step = await w.waitFor('button', RESULT, { timeout: 5000 });
      assert.equal(!!step.states.expanded, false, 'a tool result is open before its button is clicked');
      assert.equal(await shown('42xRAW'), false, 'raw tool output is visible before its tool result button is clicked');
      const block = await w.measure(mapped(kit, 'toolSteps')); const after = (await w.read('region', `Message ${reply.entry}`)).box;
      ev.steps.groupOpen = { stepsBlock: rect(block), replyY: after.y, moved: after.y - before.y };
      assert.ok(block.rect.height > 0, 'the step list has no height after the Worked button is clicked');
      assert.ok(near(after.y - before.y, block.rect.height), `the reply moved down ${after.y - before.y}, expected the step list's height ${block.rect.height}`);
      await w.shot(evidencePath(kit, 'ui-shell-tools-group-open.png'));

      await w.click('button', RESULT);
      await w.waitFor('button', RESULT, { state: 'expanded=true', timeout: 5000 });
      assert.equal(await shown('42xRAW'), true, 'the tool result button did not show the raw tool output');
      const panel = await w.measure(mapped(kit, 'toolResult')); ev.steps.resultOpen = { panel: rect(panel) };
      assert.ok(panel.rect.height > 0, 'the result panel has no height after its button is clicked');
      await w.shot(evidencePath(kit, 'ui-shell-tools-result-open.png'));
    });
  } finally { saveJson(kit, 'ui-shell-tool-steps-collapsed-until-clicked', ev); }
} };


// Catches an app that waits for the model before displaying the person's accepted input.
const personBeforeReply = chatCase('ui-shell-person-shown-before-reply', 'ui-shell R1 and turns R1, R8: accepted person input is shown while the mock reply is still held', 'person bubble appears only after assistant reply', 'ofirst', ['ready'], async (kit, w, { bot, sid }, ev) => {
  const marker = 'person shown while waiting'; const text = `${marker}\nMOCK_SLOW 12000\nMOCK_REPLY\nheld answer`;
  await w.fill('textbox', 'Message', text); await w.click('button', 'Send');
  const d = await until('accepted person input in session detail', async () => { const x = await detail(kit, bot, sid); return x.messages.some((m) => m.role === 'user' && m.text.includes(marker)) ? x : null; });
  const person = d.messages.find((m) => m.role === 'user' && m.text.includes(marker));
  assert.equal(d.messages.some((m) => m.role === 'assistant' && m.text === 'held answer'), false, 'model is still held at observation');
  const row = await w.waitFor('region', `Message ${person.entry}`); ev.steps.person = row;
  assert.ok((await w.read('region', row.name)).text.includes(marker));
});
// Catches a settled renderer that reverses accepted message and reply, drops or duplicates them.
const personOrder = chatCase('ui-shell-person-precedes-settled-reply', 'ui-shell R1, R3 and turns R1: a settled exchange renders the person once before the corresponding reply', 'message missing, duplicated or reordered in the transcript', 'oorder', ['MOCK_REPLY\nsettled order answer'], async (kit, w, { bot, sid, messages }, ev) => {
  const person = messages.find((m) => m.role === 'user'), reply = messages.find((m) => m.role === 'assistant');
  const tree = await w.tree(); const names = tree.filter((n) => n.role === 'region').map((n) => n.name);
  const p = `Message ${person.entry}`, a = `Message ${reply.entry}`; ev.steps.messageScopes = names.filter((n) => n.startsWith('Message '));
  assert.equal(names.filter((n) => n === p).length, 1); assert.equal(names.filter((n) => n === a).length, 1);
  assert.ok(names.indexOf(p) < names.indexOf(a), 'person precedes reply in accessibility reading order');
  const d = await detail(kit, bot, sid); assert.deepEqual(d.messages.map((m) => m.entry), messages.map((m) => m.entry), 'inspection does not change transcript');
});
// Catches copy actions that lose literal source, copy another row or give no success feedback.
function copyCase(role, bot) { return chatCase(`ui-shell-copy-${role}-feedback`, `ui-shell R3, Controls: Copy on a ${role} message copies its literal text and shows transient Copied feedback`, 'wrong text or message copied, or no success indication', bot, ['**literal person**\nMOCK_REPLY\n**literal answer**'], async (kit, w, { messages }, ev) => {
  const message = messages.find((m) => m.role === role); assert.ok(message); const scope = { in: { role: 'region', name: `Message ${message.entry}` } };
  await w.click('button', 'Copy', scope);
  ev.steps.clipboard = await w.eval('navigator.clipboard.readText()'); assert.equal(ev.steps.clipboard, message.text, 'clipboard contains exact source, not rendered markup');
  await w.waitFor('button', 'Copied', scope); ev.steps.feedback = 'Copied';
  await w.waitFor('button', 'Copy', { ...scope, timeout: 10000 });
}); }
// Catches unwanted repinning while reading earlier text, or failure to follow when already at the bottom.
function scrollCase(pinned, bot) { return chatCase(`ui-shell-scroll-${pinned ? 'follows-bottom' : 'holds-reader-position'}`, `ui-shell R1: new replies ${pinned ? 'follow the bottom when already pinned' : 'do not move a reader away from earlier transcript content'}`, pinned ? 'bottom-follow stops after a new reply' : 'new messages force a reading position to bottom', bot, [`MOCK_REPLY\n${lines(90, 'earlier transcript')}`], async (kit, w, { bot, sid }, ev) => {
  const selector = JSON.stringify(layoutSelector(kit, 'transcript'));
  const metrics = () => w.eval(`(()=>{const e=document.querySelector(${selector});return {top:e.scrollTop,height:e.clientHeight,total:e.scrollHeight}})()`);
  await w.eval(`(()=>{const e=document.querySelector(${selector});e.scrollTop=${pinned ? 'e.scrollHeight' : 'Math.floor((e.scrollHeight-e.clientHeight)/3)'};e.dispatchEvent(new Event('scroll'))})()`);
  await w.ready(); const before = ev.steps.before = await metrics(); assert.ok(before.total > before.height + 100, 'fixture overflows');
  const marker = `scroll ${bot}`; const result = await durable(kit, bot, sid, 'steer', `${marker}\nMOCK_REPLY\n${lines(50, 'new transcript')}`, ev.commands); assert.ok(result.status < 300);
  await until('persisted new reply', async () => (await detail(kit, bot, sid)).messages.some((m) => m.role === 'assistant' && m.text.includes('new transcript 50')));
  await until('new reply in window', async () => (await w.eval('document.body.innerText')).includes('new transcript 50'));
  await w.ready(); const after = ev.steps.after = await metrics(); assert.ok(after.total > before.total);
  if (pinned) assert.ok(after.total - after.top - after.height < 50, 'pinned reader follows to bottom');
  else assert.ok(Math.abs(after.top - before.top) <= 2, `reader moved from ${before.top} to ${after.top}`);
}); }

const botSettings = chatCase('ui-shell-bot-mark-opens-settings', 'ui-shell R1, Controls and config-editors R1: Bot settings on the header mark opens the current bot panel, retains Configuration and changes no conversation or configuration bytes', 'bot mark is inert, opens another bot panel, loses the gear or writes implicitly', 'omark', ['Bot settings keeps this conversation'], async (kit, w, { bot, sid }, ev) => {
  const file = join(kit.home, 'bots', bot, 'bot.toml'), beforeConfig = readFileSync(file, 'utf8');
  const before = await detail(kit, bot, sid), tree = await w.tree();
  assert.equal(tree.filter((n) => n.role === 'button' && n.name === 'Bot settings').length, 1, 'one interactive Bot settings mark');
  assert.equal(tree.filter((n) => n.role === 'button' && n.name === 'Configuration').length, 1, 'the Configuration gear remains');
  ev.steps.beforeExpanded = !!(await w.read('button', 'Bot settings')).states.expanded;
  await w.click('button', 'Bot settings'); await w.waitFor('complementary', `Bot panel ${bot}`);
  ev.steps.mark = await w.read('button', 'Bot settings'); ev.steps.gear = await w.read('button', 'Configuration');
  assert.equal(ev.steps.mark.states.expanded, true); assert.equal(ev.steps.gear.states.expanded, true);
  await w.waitFor('region', `Conversation ${bot}/${sid}`);
  assert.deepEqual((await detail(kit, bot, sid)).messages, before.messages, 'opening settings retains the conversation');
  assert.equal(readFileSync(file, 'utf8'), beforeConfig, 'opening settings makes no implicit configuration write');
  await w.click('button', 'Close', { in: { role: 'complementary', name: `Bot panel ${bot}` } });
  await w.waitFor('complementary', `Bot panel ${bot}`, { gone: true });
});

const botEditor = { id: 'ui-shell-bot-editor-target', title: 'ui-shell R1, R6 and app-pairing R9: the bot menu Open in VS Code requests that bot folder through the VM SSH name; capture the target without opening an editor', run: async (kit) => {
  const ev = { catches: 'wrong bot folder, VM user/data home or SSH name; accidental OS handoff', commands: [], steps: {}, captureOnly: true };
  try {
    const bot = 'oeditor'; const seeded = await seedChat(kit, bot, ['MOCK_REPLY\nEditor target observation'], ev); ev.session = seeded.sid;
    await withNativeTargets(kit, 'ui-shell-bot-editor-target', async (targets) => {
      await windowStep(kit, ev, 'ui-shell-bot-editor-target', async (w) => {
        await openChat(w, bot, seeded.sid);
        await w.hover('treeitem', `Bot ${bot}`);
        await w.waitFor('button', `Actions for ${bot}`, { in: { role: 'region', name: `Bot ${bot}` } });
        await w.click('button', `Actions for ${bot}`, { in: { role: 'region', name: `Bot ${bot}` } });
        await w.click('menuitem', 'Open in VS Code');
        ev.steps.targets = await editorTargets(targets);
        const path = `/home/myharness-user/.myharness-home/bots/${bot}`;
        assert.deepEqual(ev.steps.targets, [
          {kind:'openExternal', url:`vscode://vscode-remote/ssh-remote+myharness-ssh${path}`},
        ], 'the menu targets this bot on the one prescribed VM SSH connection');
        await w.waitFor('region', `Conversation ${bot}/${seeded.sid}`);
        assert.deepEqual((await detail(kit, bot, seeded.sid)).messages, seeded.messages, 'editor handoff changes no conversation');
      });
    });
  } finally { saveJson(kit, 'ui-shell-bot-editor-target', ev); }
} };

const chatLinks = { id: 'ui-shell-chat-file-link-targets', title: 'ui-shell R3, R6, R7, R9 and app-pairing R9: authored and auto-linked chat file paths outside harness data but inside VM user home target the VM editor; authored vscode links invoke nothing and a web link targets only the browser; capture only, never launch programs', run: async (kit) => {
  const ev = { catches: 'narrowed data-home file boundary; wrong VM editor target; authored editor scheme bypass; app navigation or OS launch', commands: [], steps: {}, captureOnly: true };
  try {
    const bot = 'olinks';
    const editor = 'vscode://vscode-remote/ssh-remote+myharness-ssh/home/myharness-user/projects/Blocked.md';
    const text = `MOCK_REPLY\n[Release file](file:///home/myharness-user/projects/Release%20note.md)\n\nPaths /home/myharness-user/projects/Absolute.md and \`~/projects/Tilde note.md\`.\n\n[Authored editor](${editor})\n\n[Example website](https://example.invalid/proof)`;
    const seeded = await seedChat(kit, bot, [text], ev); ev.session = seeded.sid;
    await withNativeTargets(kit, 'ui-shell-chat-file-link-targets', async (targets) => {
      await windowStep(kit, ev, 'ui-shell-chat-file-link-targets', async (w) => {
        await openChat(w, bot, seeded.sid); const location = await w.eval('location.href');
        const scope = { in: { role: 'region', name: `Conversation ${bot}/${seeded.sid}` } };
        await w.click('link', 'Release file', scope);
        ev.steps.file = await editorTargets(targets);
        assert.deepEqual(ev.steps.file, [
          {kind:'openExternal', url:'vscode://vscode-remote/ssh-remote+myharness-ssh/home/myharness-user/projects/Release%20note.md'},
        ], 'file URLs use the VM user-home boundary, not just harness data home');
        ev.steps.autoLinks = [];
        for (const [label, url] of [
          ['/home/myharness-user/projects/Absolute.md', 'vscode://vscode-remote/ssh-remote+myharness-ssh/home/myharness-user/projects/Absolute.md'],
          ['~/projects/Tilde note.md', 'vscode://vscode-remote/ssh-remote+myharness-ssh/home/myharness-user/projects/Tilde%20note.md'],
        ]) {
          assert.equal((await w.tree()).filter((n) => n.role === 'link' && n.name === label).length, 1, `one R9 auto-link for ${label}`);
          await w.click('link', label, scope);
          const expected = [...ev.steps.file, ...ev.steps.autoLinks, {kind:'openExternal', url}];
          const observed = await until('the auto-linked file target', async () => { const found = targets(); return found.length >= expected.length ? found : null; }, {timeout:20000, every:100});
          assert.deepEqual(observed, expected, 'auto-links use the same VM editor boundary');
          ev.steps.autoLinks.push({kind:'openExternal', url});
        }
        const allowed = [...ev.steps.file, ...ev.steps.autoLinks];
        await w.click('link', 'Authored editor', scope); await w.ready();
        await new Promise((r) => setTimeout(r, 300));
        ev.steps.blocked = targets();
        assert.deepEqual(ev.steps.blocked, allowed, 'an authored vscode scheme requests no program or editor');
        assert.equal(await w.eval('location.href'), location, 'blocked links never navigate the app');
        await w.click('link', 'Example website', scope);
        ev.steps.web = await until('the captured web target', async () => { const found = targets(); return found.length > ev.steps.blocked.length ? found : null; });
        assert.deepEqual(ev.steps.web, [...allowed, {kind:'openExternal', url:'https://example.invalid/proof'}], 'HTTP(S) uses only the browser handoff');
        assert.equal(await w.eval('location.href'), location, 'web handoff never navigates the app');
        assert.deepEqual((await detail(kit, bot, seeded.sid)).messages, seeded.messages, 'link clicks change no conversation');
      });
    });
  } finally { saveJson(kit, 'ui-shell-chat-file-link-targets', ev); }
} };


const imageAfterSend=chatCase('ui-shell-attached-image-after-send','ui-shell R8, Controls: an attached image previews, survives Send as a visible message image and opens Image without losing conversation','image discarded after send or empty thumbnail', 'oimage',['image baseline'],async(kit,w,{bot,sid},ev)=>{
 const png='iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAAAmElEQVR4nO3QMREAIBDAsBeBRMTiCmRkoEP2Xmftc382OkBrgA7QGqADtAboAK0BOkBrgA7QGqADtAboAK0BOkBrgA7QGqADtAboAK0BOkBrgA7QGqADtAboAK0BOkBrgA7QGqADtAboAK0BOkBrgA7QGqADtAboAK0BOkBrgA7QGqADtAboAK0BOkBrgA7QGqADtAboAO0BwBjyDqkyVxgAAAAASUVORK5CYII=';
 const file=evidencePath(kit,'sample.png');writeFileSync(file,Buffer.from(png,'base64'));
 await w.attachFiles([file],{role:'region',name:`Conversation ${bot}/${sid}`});
 await w.waitFor('button','Remove sample.png');
 assert.equal((await w.tree()).filter(n=>n.role==='button'&&n.name==='View image 1').length,1,'numbered image preview');
 await w.fill('textbox','Message','Image attached');await w.click('button','Send');
 const sent=await until('image persisted in person message',async()=>{const d=ev.steps.lastDetail=await detail(kit,bot,sid);ev.steps.lastView=(await w.read('region',`Conversation ${bot}/${sid}`)).text;return d.messages.find(m=>m.role==='user'&&m.text==='Image attached');},{timeout:20000,every:200});ev.steps.entry=sent.entry;
 await w.waitFor('region',`Message ${sent.entry}`);await w.click('button','View image 1',{in:{role:'region',name:`Message ${sent.entry}`}});await w.waitFor('dialog','Image');
 ev.steps.loaded=await until('decoded enlarged image',async()=>w.eval(`(()=>{const i=document.querySelector('[role="dialog"][aria-label="Image"] img');return i?.complete&&i.naturalWidth>0?{width:i.naturalWidth,height:i.naturalHeight}:null;})()`));
 await w.click('button','Close image');await w.waitFor('region',`Conversation ${bot}/${sid}`);
});

export default { section: 'ui-shell', cases: [growth, collapse, personBeforeReply, personOrder, copyCase('user', 'ocopyuser'), copyCase('assistant', 'ocopyreply'), scrollCase(false, 'ohold'), scrollCase(true, 'ofollow'), botSettings, botEditor, chatLinks, imageAfterSend] };
