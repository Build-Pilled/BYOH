
// Session titles are metadata, never instruction history. Catches wrong-row writes or saves on Cancel.
import assert from 'node:assert/strict';
import { chatCase, detail, newSession, openChat, renameSession as rename, until } from './lib.mjs';
const scope = (bot, sid) => ({ in: { role: 'treeitem', name: `Session ${bot}/${sid}` } });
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
// Inventory only: folders/status are fixture setup; no destructive action is invoked.
const menuInventory = chatCase('session-organization-menu-applicable-items', 'session-organization R4 and status R3: Session actions exposes the applicable identity, rename, folder, mark, archive and delete items', 'a required session action is absent or an inapplicable action is offered', 'omenu', ['MOCK_REPLY\nChoose a next step?'], async (kit, w, { bot, sid }, ev) => {
  ev.steps.menus = [];
  for (const state of [{ sid, folder: 'Inbox', idle: false, mark: 'Mark as read' }, { sid: ev.steps.idleSid, folder: null, idle: true, mark: 'Mark as unread' }]) {
    const target = state.sid; await openChat(w, bot, target); const before = await detail(kit, bot, target);
    await until('folder fixture visible to the owner', async () => {
      const r = await kit.api('GET', `/bots/${bot}/sessions`); assert.equal(r.status, 200);
      return r.json.sessions.find((x) => x.id === target)?.folder === state.folder;
    });
    await w.waitFor('treeitem', `Session ${bot}/${target}`); await w.hover('treeitem', `Session ${bot}/${target}`);
    await w.click('button', 'Session actions', scope(bot, target)); await w.waitFor('menu', 'Session actions'); await w.waitFor('menuitem', 'Copy thread ID'); await w.waitFor('menuitem', state.mark);
    const items = (await w.tree()).filter((n) => n.role === 'menuitem').map((n) => n.name);
    const required = ['Copy thread ID', 'Rename', ...['Inbox', 'Later'].filter((f) => f !== state.folder).map((f) => `Move to ${f}`), ...(state.folder ? ['Remove from folder'] : []), state.mark, 'Archive', 'Delete…'];
    ev.steps.menus.push({ folder: state.folder, mark: state.mark, items, required });
    for (const name of required) assert.ok(items.includes(name), `Session actions is missing ${JSON.stringify(name)}; observed ${JSON.stringify(items)}`);
    assert.equal(items.includes('Remove from folder'), !!state.folder);
    assert.equal(items.includes(state.idle ? 'Mark as read' : 'Mark as unread'), false);
    assert.equal(items.includes('Unarchive'), false);
    await w.key('Escape'); const after = await detail(kit, bot, target);
    assert.deepEqual(after.messages, before.messages, 'menu inspection does not change the transcript');
    for (const key of ['title', 'folder', 'archived']) assert.equal(after.session[key], before.session[key], `menu inspection preserves ${key}`);
  }
  await w.click('button', 'All sessions'); await w.waitFor('dialog', 'All sessions');
  const finder = { in: { role: 'dialog', name: 'All sessions' } }; await w.click('checkbox', 'Include archived', finder);
  const archivedId = ev.steps.archivedSid; await w.waitFor('treeitem', `Session ${bot}/${archivedId}`); await w.hover('treeitem', `Session ${bot}/${archivedId}`);
  await w.click('button', 'Session actions', scope(bot, archivedId)); await w.waitFor('menu', 'Session actions'); await w.waitFor('menuitem', 'Unarchive');
  const archivedItems = (await w.tree()).filter((n) => n.role === 'menuitem').map((n) => n.name); ev.steps.menus.push({ archived: true, items: archivedItems });
  for (const name of ['Copy thread ID', 'Rename', 'Move to Inbox', 'Move to Later', 'Mark as unread', 'Unarchive', 'Delete…']) assert.ok(archivedItems.includes(name), `archived Session actions is missing ${name}`);
  assert.equal(archivedItems.includes('Archive'), false); assert.equal(archivedItems.includes('Remove from folder'), false);
  await w.key('Escape'); await w.click('button', 'Close', finder); assert.equal((await detail(kit, bot, archivedId)).session.archived, true);
}, async (kit, ev) => {
  const r = await kit.api('PUT', '/bots/omenu/folders', { folders: ['Inbox', 'Later'] }); assert.equal(r.status, 200); ev.steps.folders = r.json;
  const filed = await kit.api('PATCH', `/sessions/omenu/${ev.session}`, { folder: 'Inbox' }); assert.equal(filed.status, 200);
  ev.steps.idleSid = await newSession(kit, 'omenu', 'Idle menu subject', ev.commands);
  ev.steps.archivedSid = await newSession(kit, 'omenu', 'Archived menu subject', ev.commands);
  const archived = await kit.api('PATCH', `/sessions/omenu/${ev.steps.archivedSid}`, { archived: true }); assert.equal(archived.status, 200);
});

const folderLifecycle = chatCase('session-organization-folder-lifecycle', 'session-organization R1, R2, R4, R5: create, refuse a duplicate, file, create filed, rename, remove and delete a folder without losing sessions or transcripts', 'folder controls lose membership, sessions or transcript bytes', 'ofolders', ['Folder lifecycle keeps this conversation'], async (kit, w, { bot, sid }, ev) => {
  const folder = 'Work', renamed = 'Ongoing';
  const list = async () => { const r = await kit.api('GET', `/bots/${bot}/sessions`); assert.equal(r.status, 200); return r.json; };
  const snapshot = async (label) => { const data = await list(); ev.steps[label] = data; return data; };
  const botScope = { in: { role: 'region', name: `Bot ${bot}` } };
  const newFolder = async (duplicate = false) => {
    await w.hover('treeitem', `Bot ${bot}`); await w.click('button', 'New folder', botScope); await w.waitFor('dialog', 'New folder');
    const o = { in: { role: 'dialog', name: 'New folder' } }; await w.fill('textbox', 'Name', folder, o); await w.click('button', 'OK', o);
    const stillOpen = async () => (await w.tree()).some((n) => n.role === 'dialog' && n.name === 'New folder');
    if (duplicate && await stillOpen()) {
      try { await w.click('button', 'Cancel', o); }
      catch (error) { if (!error.message.startsWith('no button "Cancel"') || await stillOpen()) throw error; }
    }
    await w.waitFor('dialog', 'New folder', { gone: true });
  };
  const sessionAction = async (id, action) => {
    await w.waitFor('treeitem', `Session ${bot}/${id}`); await w.hover('treeitem', `Session ${bot}/${id}`);
    await w.click('button', 'Session actions', scope(bot, id)); await w.click('menuitem', action);
  };
  const folderMenu = async (name) => {
    await w.waitFor('treeitem', `Folder ${bot}/${name}`); await w.hover('treeitem', `Folder ${bot}/${name}`);
    await w.click('button', 'Folder actions', { in: { role: 'treeitem', name: `Folder ${bot}/${name}` } }); await w.waitFor('menu', 'Folder actions'); await w.waitFor('menuitem', 'Rename');
  };
  const original = (await detail(kit, bot, sid)).messages;
  await newFolder(); await until('new folder in owner index', async () => (await list()).index.folders.includes(folder)); const created = await snapshot('created');
  await newFolder(true); assert.deepEqual(await snapshot('duplicate'), created, 'existing name changes no folder or session metadata');
  await w.waitFor('treeitem', `Folder ${bot}/${folder}`); await sessionAction(sid, `Move to ${folder}`);
  await until('original session filed', async () => (await detail(kit, bot, sid)).session.folder === folder); await snapshot('moved');
  assert.deepEqual((await detail(kit, bot, sid)).messages, original);
  const ids = new Set((await list()).sessions.map((s) => s.id));
  await w.hover('treeitem', `Folder ${bot}/${folder}`);
  await w.click('button', `New session in ${folder}`, { in: { role: 'treeitem', name: `Folder ${bot}/${folder}` } });
  const added = await until('one new filed session', async () => { const xs = (await list()).sessions.filter((s) => !ids.has(s.id)); return xs.length ? xs : null; });
  assert.equal(added.length, 1); const fresh = added[0]; assert.equal(fresh.folder, folder); assert.equal(fresh.origin, 'person');
  await w.waitFor('region', `Conversation ${bot}/${fresh.id}`); const freshMessages = (await detail(kit, bot, fresh.id)).messages; await snapshot('newFiled');
  await folderMenu(folder); await w.click('menuitem', 'Rename'); await w.waitFor('dialog', 'Rename folder');
  const o = { in: { role: 'dialog', name: 'Rename folder' } }; await w.fill('textbox', 'Name', renamed, o); await w.click('button', 'OK', o); await w.waitFor('dialog', 'Rename folder', { gone: true });
  await until('renamed folder and both memberships', async () => { const data = await list(); return data.index.folders.includes(renamed) && !data.index.folders.includes(folder) && [sid, fresh.id].every((id) => data.sessions.find((s) => s.id === id)?.folder === renamed); }); await snapshot('renamed');
  await w.waitFor('treeitem', `Folder ${bot}/${renamed}`); await sessionAction(sid, 'Remove from folder');
  await until('one removed, one retained', async () => (await detail(kit, bot, sid)).session.folder === null && (await detail(kit, bot, fresh.id)).session.folder === renamed); await snapshot('removed');
  await folderMenu(renamed); const items = (await w.tree()).filter((n) => n.role === 'menuitem').map((n) => n.name); ev.steps.folderMenu = items;
  assert.ok(items.includes('Delete…'), `confirmation-opening Folder actions item is Delete…; observed ${JSON.stringify(items)}`);
  await w.click('menuitem', 'Delete…'); await w.waitFor('dialog', 'Delete folder');
  const warning = await w.read('dialog', 'Delete folder'); ev.steps.deleteWarning = warning.text;
  await w.read('button', 'Cancel', { in: { role: 'dialog', name: 'Delete folder' } });
  await w.click('button', 'Delete', { in: { role: 'dialog', name: 'Delete folder' } });
  await until('folder deleted, sessions retained unfiled', async () => { const data = await list(); return !data.index.folders.includes(renamed) && [sid, fresh.id].every((id) => data.sessions.find((s) => s.id === id)?.folder === null); }); await snapshot('deleted');
  assert.deepEqual((await detail(kit, bot, sid)).messages, original); assert.deepEqual((await detail(kit, bot, fresh.id)).messages, freshMessages);
});


const dragFolder=chatCase('session-organization-drag-in-and-out','session-organization R2, R5: pointer-drag a thread into a folder and onto an unfiled thread; only that membership changes and transcript remains intact','drag no-op, wrong UUID or moved transcript', 'odrag',['drag baseline'],async(kit,w,{bot,sid},ev)=>{
 await kit.api('PUT',`/bots/${bot}/folders`,{folders:['Drag folder']});const anchor=await newSession(kit,bot,'Unfiled anchor',ev.commands);await openChat(w,bot,sid);
 const before=await detail(kit,bot,sid);await w.waitFor('treeitem',`Folder ${bot}/Drag folder`);
 await w.drag({role:'treeitem',name:`Session ${bot}/${sid}`},{role:'treeitem',name:`Folder ${bot}/Drag folder`});
 await until('drag stored folder',async()=>(await detail(kit,bot,sid)).session.folder==='Drag folder');
 await w.waitFor('treeitem',`Session ${bot}/${sid}`);
 await until('unfiled anchor row or its expanded owner list',async()=>{
  if((await w.tree()).some(n=>n.role==='treeitem'&&n.name===`Session ${bot}/${anchor}`))return true;
  const opts={in:{role:'region',name:`Bot ${bot}`}};
  try{const more=await w.read('treeitem',/^Show all \d+ sessions?$/,opts);await w.click('treeitem',more.name,opts);}
  catch(error){if(!error.message.startsWith('no treeitem '))throw error;}
  return false;
 },{timeout:20000,every:100});
 await w.waitFor('treeitem',`Session ${bot}/${anchor}`);
 await w.drag({role:'treeitem',name:`Session ${bot}/${sid}`},{role:'treeitem',name:`Session ${bot}/${anchor}`});
 await until('drag stored unfiled',async()=>(await detail(kit,bot,sid)).session.folder===null);
 assert.equal((await detail(kit,bot,anchor)).session.folder,null);assert.deepEqual((await detail(kit,bot,sid)).messages,before.messages);
 ev.steps={sid,anchor,folder:'Drag folder',finalFolder:null};
});

export default { section: 'session-organization', cases: [...cases, menuInventory, folderLifecycle, dragFolder] };
