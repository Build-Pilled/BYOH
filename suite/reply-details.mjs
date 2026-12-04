
// Catches repeated model labels, missing first labels or labels leaking onto person messages.
import assert from 'node:assert/strict';
import { chatCase, detail, until } from './lib.mjs';
const cases = [false, true].map((reload) => chatCase(`reply-details-model-label-once${reload ? '-after-reload' : ''}`, `reply-details R1, R3, R6: consecutive replies with one recorded model show its label once, only on the first reply${reload ? ', also after reload' : ''}`, 'model label on every reply, on person text or lost at reload', reload ? 'omodreload' : 'omodel', ['model first', 'model second'], async (kit, w, { bot, sid, messages }, ev) => {
  const replies = messages.filter((m) => m.role === 'assistant'); assert.equal(replies.length, 2); assert.ok(replies[0].model); assert.equal(replies[0].model, replies[1].model, 'same-model fixture');
  if (reload) { const origin = await w.eval('performance.timeOrigin'); await w.eval('location.reload()'); await until('new document after reload', async () => (await w.eval('performance.timeOrigin')) !== origin); }
  await w.waitFor('region', `Message ${replies.at(-1).entry}`); await w.ready();
  const tree = await w.tree(); const labels = tree.filter((n) => n.role === 'group' && n.name.startsWith('Model ')); ev.steps.labels = labels;
  assert.equal(labels.length, 1, 'one model label for consecutive equal recorded models');
  // Scoped AX reads, not presentation labels, prove it belongs to the first final reply.
  const first = await w.read('group', labels[0].name, { in: { role: 'region', name: `Message ${replies[0].entry}` } }); assert.equal(first.name, labels[0].name);
  const before = await detail(kit, bot, sid); assert.deepEqual(before.messages, messages, 'rendering/reload does not rewrite stored details');
}));

const contextCount = chatCase('reply-details-context-used', 'reply-details R1, R4, R5, Controls: context is a named used-token count with the stored reply value and signed change, not a stray number', 'unlabelled, invented or miscomputed context count', 'ocontext', ['MOCK_USAGE 8400\nMOCK_REPLY\nFirst context reply','MOCK_USAGE 10000\nMOCK_REPLY\nSecond context reply'], async(kit,w,{bot,sid,messages},ev)=>{
 const replies=messages.filter(m=>m.role==='assistant');assert.equal(replies.length,2);
 const expected=['Context 8.4k','Context 10k (+1.6k)'];
 ev.steps.groups=(await w.tree()).filter(n=>n.role==='group'&&n.name.startsWith('Context '));
 assert.equal(ev.steps.groups.length,2,'two named Context groups');
 for(let i=0;i<2;i++)await w.read('group',expected[i],{in:{role:'region',name:`Message ${replies[i].entry}`}});
 assert.deepEqual((await detail(kit,bot,sid)).messages,messages,'reading context rewrites nothing');
});

export default { section: 'reply-details', cases: [...cases, contextCount] };
