const {test}=require('node:test'),A=require('node:assert/strict'),C=require('./core'),M=require('./semantics'),T=require('./transitions');
require('./fixtures');require('./reference-fixtures');require('./v2-fixtures');
const f=global.FlowFixtures.at(-1),tr=f.trace;
test('version explicite, legacy et rejet des versions inconnues',()=>{
 A.equal(C.versionOf({}),1);A.equal(C.versionOf({schemaVersion:1}),1);A.equal(C.versionOf(tr),2);
 for(const schemaVersion of [0,3,null,'2'])A.throws(()=>C.validate({...tr,schemaVersion}),/Version/);
 A.throws(()=>C.validate({...tr,schemaVersion:1}),/println/);
 A.throws(()=>C.validate({...tr,events:[{...tr.events[3],step:0}],schemaVersion:1}),/count/);
});
test('chronologie exacte, retour arrière, aucun jeton pour println',()=>{
 M.validateBundle(f);const snap=JSON.stringify(f);
 const expected=[[],['start'],['start'],['start'],['start','value: 7\nobserved'],['start','value: 7\nobserved'],['start','value: 7\nobserved']];
 for(const cursor of [0,1,2,3,4,5,6,3,0,6]){
  const frame=C.project(tr,cursor),p=M.consoleProjection(frame,f);
  A.deepEqual(p.rows.map(r=>r.text),expected[cursor]);A.equal(p.partial,false);
  A.equal(p.pending,cursor<6);A.equal(p.recordedLines,cursor===0?0:cursor<4?1:3);
  if(cursor===1){A.equal(frame.tokens.length,0);A.equal(frame.items.size,0);A.equal(T.describe(frame,C.project(tr,0)).kind,'println');}
 }
 A.equal(JSON.stringify(f),snap);
});
test('println sans graphe, chaîne vide et sortie inconnue',()=>{
 const trace={schemaVersion:2,graph:{nodes:[],edges:[]},events:[{step:0,type:'println',stdout:0,count:1}],truncated:false};
 const scenario={trace,stdout:[''],viewLines:[]};M.validateBundle(scenario);
 A.equal(M.consoleRows(C.project(trace,1),scenario)[0].text,'');
 A.equal(M.consoleRows(C.project(trace,1),{})[0].text,null);
 A.equal(M.consoleProjection(C.project(trace,1),{}).partial,true);
 A.equal(C.project(trace,1).complete,true);
});
test('plages incompatibles, index, versions et bundle discordant rejetés',()=>{
 for(const patch of [{stdout:3},{count:0},{count:1.5},{count:undefined},{node:1}]){
  const events=structuredClone(tr.events);Object.assign(events[0],patch);A.throws(()=>C.validate({...tr,events}));
 }
 const events=structuredClone(tr.events);events[3].index=4;A.throws(()=>C.validate({...tr,events}),/Index view/);
 for(const stdout of [['start'],['start','value: 7','wrong'],[...f.stdout,'unrecorded']])A.throws(()=>M.validateBundle({...f,stdout}));
 A.throws(()=>M.validateBundle({...f,viewLines:['wrong']}));A.throws(()=>M.validateBundle({...f,stdout:[0]}));
});
test('troncature : préfixe seulement, jamais fin normale ni sortie future',()=>{
 const trace={...tr,events:tr.events.slice(0,3),truncated:true};const bundle={...f,trace};M.validateBundle(bundle);
 const end=C.project(trace,3);A.equal(end.complete,false);A.equal(M.consoleProjection(end,bundle).partial,true);A.deepEqual(M.consoleRows(end,bundle).map(r=>r.text),['start']);
});
test('trace v1 : texte view exact mais chronologie stdout non garantie',()=>{
 const legacy=global.FlowFixtures[0],frame=C.project(legacy.trace,legacy.trace.events.length);M.validateBundle(legacy);
 A.equal(M.consoleProjection(frame,legacy).version,1);A.equal(M.consoleProjection(frame,legacy).partial,true);
 A.deepEqual(M.consoleRows(frame,legacy).map(r=>r.text),legacy.viewLines);
});
test('erreur observée après stdout, pas de sortie ni fin normale inventée',()=>{
 const trace={...tr,events:[...tr.events,{step:6,type:'error',line:3,column:1,message:'test'}]};
 const frame=C.project(trace,7);A.equal(frame.complete,false);A.equal(frame.error.message,'test');A.deepEqual(M.consoleRows(frame,f).map(r=>r.text),['start','value: 7\nobserved']);
});
