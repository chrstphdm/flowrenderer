const {test}=require("node:test");
const assert=require("node:assert/strict");
const {createReplay,API_VERSION}=require("../dist");
const C=require("../prototype/core"),M=require("../prototype/semantics"),T=require("../prototype/transitions");
require("../prototype/fixtures");require("../prototype/reference-fixtures");require("../prototype/v2-fixtures");
const fixtures=global.FlowFixtures;
const fixture=fixtures.at(-1);
test("all historical and v2 fixtures use the same event projection",()=>{
 for(const f of fixtures){
  const session=createReplay(f),trace=f.trace,plan=C.layout(trace.graph);
  assert.deepEqual(session.getLayout(),plan);
  const positions=trace.events.length<200?[...Array(trace.events.length+1).keys()]:[0,1,120,Math.floor(trace.events.length/2),trace.events.length-1,trace.events.length];
  for(const cursor of [...positions,0,trace.events.length]){
   const s=session.seek(cursor),frame=C.project(trace,cursor),prev=cursor?C.project(trace,cursor-1):null;
   assert.deepEqual(s.frame,frame);assert.deepEqual(s.previousFrame,prev);
   assert.deepEqual(s.transition,T.describe(frame,prev));assert.deepEqual(s.console,M.consoleProjection(frame,f));
   assert.equal(session.getCursor(),cursor);
   for(const mode of ["detail","compact","overview"])assert.deepEqual(session.getPositions(mode),C.positions(plan,frame,mode));
  }
 }
});
test("host can share an absolute cursor between graph and console; no implicit progress",()=>{
 const r=createReplay(fixture);
 assert.equal(API_VERSION,"0.5.3-alpha.0");assert.deepEqual(r.getInfo(),{version:2,eventCount:6,truncated:false});
 const a=r.seek(4),b=r.getSnapshot();assert.deepEqual(a,b);assert.notEqual(a,b);
 assert.deepEqual(a.console.rows.map(x=>x.text),["start","value: 7\nobserved"]);
 assert.equal(r.seek(1).frame.tokens.length,0);assert.equal(r.getSnapshot().console.rows.length,1);
 assert.equal(r.seek(0).console.rows.length,0);assert.equal(r.getCursor(),0);
});
test("input, output, layout and independent sessions are isolated",()=>{
 const input=structuredClone(fixture),a=createReplay(input),b=createReplay(input);
 input.trace.events[1].value.text="mutated";input.stdout[0]="mutated";
 const snap=a.seek(4);snap.frame.items.get(1).value.text="wrong";snap.frame.items.clear();
 snap.frame.tokens.length=0;snap.console.rows[0].text="wrong";
 const plan=a.getLayout();plan.nodes[0].kind="wrong";
 assert.equal(a.getSnapshot().frame.items.get(1).value.text,"7");
 assert.equal(a.getSnapshot().console.rows[0].text,"start");assert.equal(a.getLayout().nodes[0].kind,"of");
 assert.equal(b.getCursor(),0);assert.equal(b.getSnapshot().frame.items.size,0);
});
test("invalid cursor rejects atomically; same cursor returns detached snapshot",()=>{
 const r=createReplay(fixture);const a=r.seek(3);
 for(const cursor of [-1,7,1.2,NaN,Infinity,"3"])assert.throws(()=>r.seek(cursor),RangeError);
 assert.deepEqual(r.getSnapshot(),a);assert.deepEqual(r.seek(3),a);
 assert.throws(()=>r.getPositions("bad"),RangeError);
});
test("queues, lineage and dependency inspection follow the same frame",()=>{
 const join=fixtures[2],r=createReplay(join);r.seek(7);
 assert.deepEqual([...r.getLineage(4)].sort(),[2,3]);assert.equal(r.getDependencies(3).nodes.get(1),"upstream");
 assert.equal(r.getDependencies(3).nodes.get(4),"downstream");
 assert.equal(r.getQueues().reduce((n,q)=>n+q.count,0),r.getSnapshot().frame.tokens.filter(t=>t.place==="node").length);
 assert.equal([...r.getEdgeStats().values()].reduce((n,e)=>n+e.pending,0),r.getSnapshot().frame.tokens.filter(t=>t.place==="edge").length);
 r.seek(0);assert.equal(r.getLineage(4).size,0);
});
test("graphless, truncated and error traces do not invent output or success",()=>{
 const trace={schemaVersion:2,graph:{nodes:[],edges:[]},events:[{step:0,type:"println",stdout:0,count:1}],truncated:true};
 const r=createReplay({trace,stdout:["observed","unrecorded"]}),s=r.seek(1);
 assert.equal(s.frame.complete,false);assert.equal(s.console.partial,true);assert.deepEqual(s.console.rows.map(x=>x.text),["observed"]);
 const e=createReplay({trace:{...trace,truncated:false,events:[...trace.events,{step:1,type:"error",line:2,column:1,message:"failure"}]},stdout:["observed"]}).seek(2);
 assert.equal(e.frame.error.message,"failure");assert.equal(e.frame.complete,false);assert.equal(e.console.recordedLines,1);
});
test("invalid structure and item references rejected without executing script",()=>{
 for(const mutate of [
  b=>b.trace.schemaVersion=3,b=>b.trace.graph.nodes[0].id="1",b=>b.trace.events[1].value.data={unrecognised:true},
  b=>b.trace.events[2].item=99,b=>b.trace.events[1].parents=[9],b=>b.stdout=["wrong"],
  b=>{const a=[];a.push(a);b.trace.events[1].value.data=a;}
 ]){
  const b=structuredClone(fixture);mutate(b);assert.throws(()=>createReplay(b));
 }
 const input={...fixture,presentation:{shortLabel(){throw Error("must not execute");}}};
 assert.doesNotThrow(()=>createReplay(input));
});
