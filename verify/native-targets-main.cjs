// Test-only native launch boundary: record targets, never call an OS handler.
const { entry, output, daemon } = globalThis.__BYOH_NATIVE_TARGETS__;
const { writeFileSync, renameSync } = require('node:fs');
const Module = require('node:module');
const electron = require('electron');
const events = [];
function record(event) {
  events.push(event);
  writeFileSync(output + '.tmp', JSON.stringify(events, null, 2));
  renameSync(output + '.tmp', output);
}
writeFileSync(output, '[]');
const shell = new Proxy(electron.shell, { get(target, name) {
  if (name === 'openExternal') return async (url) => { record({ kind: 'openExternal', url }); };
  if (name === 'openPath') return async (path) => { record({ kind: 'openPath', path }); return 'Native launch held by evidence capture'; };
  if (name === 'showItemInFolder') return (path) => { record({ kind: 'showItemInFolder', path }); };
  return Reflect.get(target, name);
} });
const wrapped = new Proxy(electron, { get(target, name) { return name === 'shell' ? shell : Reflect.get(target, name); } });
const load = Module._load;
Module._load = function (name, ...rest) { return name === 'electron' ? wrapped : load.call(this, name, ...rest); };
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  if (String(input) === daemon + '/host/open-path') {
    const { path, waitForWindow } = JSON.parse(init.body);
    record({ kind: 'editorRequest', path, waitForWindow });
    // Exercise target construction without discovering or calling a real editor.
    return new Response(JSON.stringify({ status: waitForWindow ? 'opened' : 'no-window', path }), { headers: { 'content-type': 'application/json' } });
  }
  return realFetch(input, init);
};
require(entry);
