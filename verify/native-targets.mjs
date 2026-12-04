// Run-owned capture of native launch targets from the real Electron app.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

async function stopWindow(kit) {
  for (const name of ['app', 'xvfb']) {
    await kit.kill(name, 'SIGTERM', 3); await kit.kill(name, 'SIGKILL', 2);
    delete kit.state[name];
  }
  kit.save();
}
export async function withNativeTargets(kit, id, body) {
  const descriptor = kit.desc;
  if (!descriptor.app?.length) return body(() => []); // windowStep reports the missing app normally
  const [electron, entry, ...args] = descriptor.app;
  assert.ok(electron && entry && !entry.startsWith('-'), 'native target capture needs the Electron command followed by its app entry');
  await stopWindow(kit);
  const output = join(kit.root, 'logs', `${id}-native-targets.json`);
  const bootstrap = join(kit.root, `${id}-native-targets.cjs`);
  const config = { entry: resolve(kit.root, entry), output, daemon: kit.url };
  writeFileSync(bootstrap, `globalThis.__BYOH_NATIVE_TARGETS__ = ${JSON.stringify(config)};\nrequire(${JSON.stringify(fileURLToPath(new URL('./native-targets-main.cjs', import.meta.url)))});\n`);
  kit.loaded = { ...descriptor, app: [electron, bootstrap, ...args] };
  const read = () => JSON.parse(readFileSync(output, 'utf8')).filter((e) => e.kind !== 'editorRequest');
  try { return await body(read); }
  finally { try { await stopWindow(kit); } finally { kit.loaded = descriptor; } }
}

// Return the observed sequence even when an expected handoff is absent, so the
// case fails on its semantic assertion and retains the actual empty sequence.
export async function editorTargets(read) {
  const end = Date.now() + 20000;
  let events;
  do {
    events = read();
    if (events.some((e) => e.kind === 'openExternal')) return events;
    await new Promise((r) => setTimeout(r, 100));
  } while (Date.now() < end);
  return events;
}
