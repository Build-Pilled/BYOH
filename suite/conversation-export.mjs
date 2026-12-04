// Choice-only archive observations: saved bytes first, then a plain offline browser using the kit's pinned Electron.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { connect } from '../verify/driver.mjs';
import { chatCase, detail, evidencePath, until } from './lib.mjs';
const PINS = JSON.parse(readFileSync(new URL('../verify/pins.json', import.meta.url), 'utf8'));

async function viewerRuntime(kit, ev) {
  const cache = process.env.BYOH_KIT_CACHE ?? join(process.env.XDG_CACHE_HOME ?? join(homedir(), '.cache'), 'myharness-kit');
  const disposable = join(kit.root, 'archive-runtime');
  let dir = [join(cache, `electron-${PINS.electron}`), disposable].find((d) => existsSync(join(d, 'node_modules/electron/path.txt')));
  if (!dir) {
    // Same pin/fetch as the kit selftest, but installs stay inside this disposable run.
    dir = disposable; mkdirSync(dir, { recursive: true }); writeFileSync(join(dir, 'package.json'), '{"private":true}\n');
    for (const argv of [['npm', '--prefix', dir, 'install', '--no-audit', '--no-fund', '--no-save', '--ignore-scripts', `electron@${PINS.electron}`], [process.execPath, join(dir, 'node_modules/electron/install.js')]]) {
      const r = await kit.run_(argv, { env: { npm_config_cache: join(kit.root, 'npm-cache'), ELECTRON_CACHE: join(kit.root, 'electron-cache') }, timeout: 600000 });
      ev.commands.push({ argv, ...r }); assert.equal(r.code, 0, `pinned archive browser setup: ${r.stderr}`);
    }
  }
  const pkg = join(dir, 'node_modules/electron'); assert.equal(JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8')).version, PINS.electron);
  ev.steps.viewerVersion = PINS.electron;
  return join(pkg, 'dist', readFileSync(join(pkg, 'path.txt'), 'utf8').trim());
}
async function offlineViewer(kit, file, id, ev, body) {
  const runtime = await viewerRuntime(kit, ev), profile = join(kit.root, `viewer-${id}`), script = join(kit.root, 'bin', `viewer-${id}.cjs`);
  const denied = evidencePath(kit, `${id}-denied-requests.json`); const url = pathToFileURL(file).href;
  writeFileSync(script, `const {app,BrowserWindow,session}=require('electron');const fs=require('node:fs');
const url=${JSON.stringify(url)},profile=${JSON.stringify(profile)},denied=${JSON.stringify(denied)};app.setPath('userData',profile);app.setPath('sessionData',profile);
const rejected=[];fs.writeFileSync(denied,'[]');let win;
app.whenReady().then(async()=>{const s=session.fromPartition('archive');s.webRequest.onBeforeRequest({urls:['<all_urls>']},(r,done)=>{const allow=r.url===url||r.url.startsWith('data:');if(!allow){rejected.push(r.url);fs.writeFileSync(denied,JSON.stringify(rejected));}done({cancel:!allow});});
win=new BrowserWindow({width:1000,height:700,webPreferences:{session:s,sandbox:true,nodeIntegration:false,contextIsolation:true}});win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',e=>e.preventDefault());await win.loadURL(url);});
app.on('window-all-closed',()=>app.quit());for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>app.exit(0));`);
  const name = `archive-${id}`; kit.spawnOwned(name, [runtime, '--use-mock-keychain', '--password-store=basic', '--disable-gpu', '--ozone-platform=x11', '--remote-debugging-port=0', `--user-data-dir=${profile}`, script], { DISPLAY: `:${kit.state.xvfb.display}` });
  let v, bodyFailed = false;
  try {
    const port = await until('offline viewer testing connection', async () => { try { return Number(readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0]); } catch { return null; } }, { timeout: 30000 });
    v = await connect({ port, urlPrefix: url }); await v.ready(); await body(v);
    assert.deepEqual(JSON.parse(readFileSync(denied, 'utf8')), [], 'archive attempts no nonlocal resource load');
  } catch (error) { bodyFailed = true; throw error; }
  finally {
    let captureError;
    try {
      if (v) {
        await v.shot(evidencePath(kit, `${id}-archive.png`)).catch((e) => { captureError = e; ev.archiveShotError = e.message; });
        await v.tree(evidencePath(kit, `${id}-archive-tree.json`)).catch((e) => { captureError ??= e; ev.archiveTreeError = e.message; });
      }
    } finally { v?.close(); await kit.kill(name, 'SIGTERM', 3); await kit.kill(name, 'SIGKILL', 2); }
    if (!bodyFailed && captureError) throw captureError;
  }
}
async function prepareDownloads(kit) {
  const env = kit.env(); mkdirSync(join(env.HOME, 'Downloads'), { recursive: true });
  writeFileSync(join(env.XDG_CONFIG_HOME, 'user-dirs.dirs'), 'XDG_DOWNLOAD_DIR="$HOME/Downloads"\n');
}
const longReply = Array.from({ length: 100 }, (_, i) => `Archive paragraph ${i + 1}.\n`).join('\n');
const cases = [false, true].map((narrow) => chatCase(`conversation-export-saved-html-${narrow ? 'narrow' : 'scrolls'}`, `conversation-export R2, R7, R10: the saved offline HTML ${narrow ? 'keeps controls usable at narrow width without horizontal page overflow' : 'scrolls through a long conversation while its controls stay available'}`, 'saved HTML cannot scroll, loses controls or overflows the viewport', narrow ? 'oarchiven' : 'oarchive', [`MOCK_REPLY\n${longReply}`], async (kit, w, { bot, sid }, ev) => {
  const before = await detail(kit, bot, sid), downloads = join(kit.env().HOME, 'Downloads');
  const names = () => existsSync(downloads) ? readdirSync(downloads).filter((n) => n.endsWith('.html')) : [];
  const old = names(); await w.waitFor('button', 'Save', { state: 'disabled=false' }); await w.click('button', 'Save');
  const added = await until('new HTML in isolated Downloads', async () => {
    const notices = await w.eval(`Array.from(document.querySelectorAll('[role="status"]')).map(e=>e.textContent)`); ev.steps.saveNotices = [...new Set([...(ev.steps.saveNotices ?? []), ...notices])];
    assert.equal(notices.some((s) => s.startsWith('Save failed:')), false, `export failed: ${notices.join('; ')}`);
    const xs = names().filter((n) => !old.includes(n)); return xs.length ? xs : null;
  }, { timeout: 30000 });
  assert.equal(added.length, 1); const file = join(downloads, added[0]); assert.match(readFileSync(file, 'utf8'), /^<!doctype html>/i); ev.steps.saved = { name: added[0], bytes: readFileSync(file).length };
  assert.deepEqual((await detail(kit, bot, sid)).messages, before.messages, 'Save does not rewrite conversation');
  await offlineViewer(kit, file, narrow ? 'narrow' : 'scroll', ev, async (v) => {
    await v.viewport(narrow ? 420 : 1000, 700, 1);
    for (const name of ['Select all', 'Select none', 'Save as Markdown', 'Save as HTML']) await v.waitFor('button', name);
    const metrics = () => v.eval('({top:scrollY,height:innerHeight,total:document.documentElement.scrollHeight,width:innerWidth,contentWidth:document.documentElement.scrollWidth})');
    ev.steps.before = await metrics(); assert.ok(ev.steps.before.total > ev.steps.before.height + 100, 'long exported transcript overflows vertically');
    await v.key('Mod+End'); await until('archive scrolled by keyboard', async () => (await metrics()).top > 100);
    ev.steps.after = await metrics();
    if (narrow) assert.ok(ev.steps.after.contentWidth <= ev.steps.after.width + 2, 'no horizontal page overflow');
    for (const name of ['Select all', 'Select none', 'Save as Markdown', 'Save as HTML']) { const b = await v.read('button', name); assert.ok(b.box.y >= 0 && b.box.y + b.box.h <= 700, `${name} remains on screen`); }
  });
}, prepareDownloads));
export default { section: 'conversation-export', cases };
