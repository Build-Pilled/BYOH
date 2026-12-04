import assert from'node:assert/strict';
import{chatCase,detail,layoutSelector,mapped,mockSaw,until}from'./lib.mjs';
const framing=chatCase('annotations-user-framing','annotations R1, R4, R5, Controls: pointer-selected reply and comment send a literal user-framed annotation, not person framing or a system instruction','wrong framing or annotation lost in Send','oannot',['MOCK_REPLY\n'+Array.from({length:100},(_,i)=>`Earlier reading line ${i+1}`).join('\n'),'MOCK_REPLY\nAnnotation phrase for review.'],async(kit,w,{bot,sid,messages},ev)=>{
 const reply=messages.findLast(m=>m.role==='assistant');await w.select('StaticText','Annotation phrase for review.',undefined,undefined,{in:{role:'region',name:`Message ${reply.entry}`}});
 await w.ready();assert.equal((await w.tree()).filter(n=>n.role==='button'&&n.name==='Annotate selection').length,1,'named pointer annotation action');
 const transcript=await w.measure(mapped(kit,'transcript'));const action=await w.measure({role:'button',name:'Annotate selection'});
 const selector=layoutSelector(kit,'transcript');ev.steps.scrollTop=await w.eval(`document.querySelector(${JSON.stringify(selector)}).scrollTop`);assert.ok(ev.steps.scrollTop>0,'fixture selects a lower reply in a scrolled transcript');
 assert.ok(action.rect.y>=transcript.rect.y&&action.rect.y+action.rect.height<=transcript.rect.y+transcript.rect.height,'pointer annotation action is visible in the scrolled transcript');
 await w.click('button','Annotate selection');await w.waitFor('dialog','Annotation 1');
 await w.fill('textbox','Comment on annotation 1','Keep this precise.');await w.click('button','Save',{in:{role:'dialog',name:'Annotation 1'}});
 await w.waitFor('region','Annotations');await w.fill('textbox','Message','Annotation observation');await w.click('button','Send');
 const sent=await until('serialized annotation in transcript',async()=>{const d=await detail(kit,bot,sid);return d.messages.find(m=>m.role==='user'&&m.text.startsWith('Annotation observation\n\n<annotations>'));});
 const preamble='The user annotated text shown in this chat. Each item gives the exact text they selected, then their comment about it. An item with no comment still means the user is pointing at that text.';
 assert.ok(sent.text.includes(preamble));assert.ok(!sent.text.includes('The person annotated'));assert.ok(sent.text.includes('Selected:\n"Annotation phrase for review."\n\nComment:\nKeep this precise.'));assert.ok(sent.text.endsWith('</annotations>'));
 await until('annotation seen as user input',async()=>(mockSaw(kit,'Annotation observation')).then(x=>x.length>0));
 await w.waitFor('region',`Message ${sent.entry}`);assert.ok((await w.read('region',`Message ${sent.entry}`)).text.includes(preamble));Object.assign(ev.steps,{source:reply.entry,sent:sent.text});
});export default{section:'annotations',cases:[framing]};
