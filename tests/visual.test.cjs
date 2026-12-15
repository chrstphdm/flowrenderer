const {test}=require("node:test");
const A=require("node:assert/strict");
const {layoutGraph,portId}=require("../.visual-test/layout.js");
const {presentGraph}=require("../.visual-test/model.js");
const {createReplay}=require("../dist");
const fixture=require("../examples/svelte-consumer/fixture.json");
const n=id=>({id,kind:"map",line:1,column:1});
const e=(id,from,to,output,port)=>({id,from,to,output,port,name:null});
test("ELK places multi-port DAG, including parallel edges and disconnected nodes, deterministically",async()=>{
 const graph={nodes:[n(0),n(1),n(2),n(3),n(4)],edges:[e(0,0,1,0,0),e(1,0,1,1,2),e(2,0,2,1,0),e(3,1,3,0,0),e(4,2,3,0,1)]};
 const a=await layoutGraph(graph),b=await layoutGraph({nodes:[...graph.nodes].reverse(),edges:[...graph.edges].reverse()});
 A.deepEqual(a,b);A.equal(a.nodes.length,5);
 const byId=new Map(a.nodes.map(n=>[n.id,n]));
 A.deepEqual(byId.get(0).outputs,[0,1]);A.deepEqual(byId.get(1).inputs,[0,2]);A.deepEqual(byId.get(3).inputs,[0,1]);
 A.notEqual(portId(0,"in",0),portId(0,"out",0));
 for(const n of a.nodes){A.ok(Number.isFinite(n.x)&&Number.isFinite(n.y)&&n.width>0&&n.height>0);}
 for(const e of graph.edges)A.ok(byId.get(e.to).x>=byId.get(e.from).x+byId.get(e.from).width);
 for(const x of a.nodes)for(const y of a.nodes)if(x.id!==y.id)A.ok(x.x+x.width<=y.x||y.x+y.width<=x.x||x.y+x.height<=y.y||y.y+y.height<=x.y);
 A.deepEqual(await layoutGraph({nodes:[],edges:[]}),{nodes:[]});
});
test("presentation matches every recorded prefix, with a stable layout and zero-valued IDs",async()=>{
 const graph=fixture.trace.graph,replay=createReplay(fixture),layout=await layoutGraph(graph),before=structuredClone(layout);
 for(const i of [0,1,2,3,4,5,6,7,8,9,2,0]){
  const frame=replay.seek(i).frame,p=presentGraph(graph,layout.nodes,frame);
  for(const n of graph.nodes){
   const got=p.nodes.get(n.id);A.equal(got.received,frame.counts[n.id].received);A.equal(got.emitted,frame.counts[n.id].emitted);A.equal(got.discarded,frame.counts[n.id].discarded);
   A.equal(got.waiting,frame.tokens.filter(t=>t.place==="node"&&t.node===n.id).length);
   A.equal(got.terminal,frame.tokens.filter(t=>t.place==="out"&&t.node===n.id).length);
   A.ok(got.preview.length<=3);
  }
  for(const e of graph.edges){A.equal(p.edges.get(e.id).pending,frame.tokens.filter(t=>t.place==="edge"&&t.edge===e.id).length);A.equal(p.edges.get(e.id).closed,frame.closed.has(e.id));}
  A.deepEqual(layout,before);
  if(i===1)A.ok([...p.nodes.values()].every(n=>!n.active));
  if(i===2){A.equal(p.nodes.get(0).active,true);A.equal(p.edges.get(0).pending,1);}
 }
});

const {describeValue,tokenLabel,PREVIEW_LIMIT}=require("../.visual-test/values.js");
test("data descriptors preserve observed types, no tuple inference",()=>{
 for(const [data,kind] of [[{path:"/tmp/x.fastq"},"file"],[{map:[["a",1]]},"map"],[[1,2],"array"],["<img>","string"],[0,"number"],[false,"boolean"],[null,"null"]]){
  A.equal(describeValue(data).kind,kind);
 }
 A.equal(describeValue({path:"/tmp/x.fastq"}).text,"x.fastq");A.equal(describeValue([1,2]).text,"[0] 1 · 2"); A.equal(describeValue([]).text,"0 items"); A.equal(describeValue([[1],2]).text,"2 items"); A.equal(describeValue(["A01",3]).text,'[0] "A01" · 2');
 A.match(describeValue("x".repeat(80)).text,/…$/);
});
test("fork occurrences remain distinct, previews bounded and rewind exact",async()=>{
 const graph={nodes:[n(0),n(1),n(2)],edges:[e(0,0,1,0,0),e(1,0,2,0,0)]};
 const events=Array.from({length:6},(_,item)=>({step:item,type:"emit",node:0,output:0,item,parents:[],value:{text:String(item),data:item}}));
 events.push({step:6,type:"deliver",edge:0,item:0});
 const replay=createReplay({trace:{schemaVersion:2,graph,events,truncated:false},stdout:[],viewLines:[]});
 const placement=await layoutGraph(graph);
 const p=presentGraph(graph,placement.nodes,replay.seek(6).frame);
 for(const id of [0,1]){const edge=p.edges.get(id);A.equal(edge.pending,6);A.equal(edge.preview.length,PREVIEW_LIMIT);A.deepEqual(edge.preview.map(t=>t.key),[0,1,2].map(i=>i+":"+id));}
 const after=presentGraph(graph,placement.nodes,replay.seek(7).frame);A.equal(after.edges.get(0).pending,5);A.equal(after.edges.get(1).pending,6);
 const waiting=after.nodes.get(1).preview[0];A.equal(waiting.key,"0:0");A.match(tokenLabel(waiting),/input 0/);
 A.equal(presentGraph(graph,placement.nodes,replay.seek(0).frame).edges.get(0).preview.length,0);
});

const {eventPresentation,planMotion}=require("../.visual-test/motion.js");
test("motion is requested only for a consecutive displayed cursor",()=>{
 const r=createReplay(fixture),g=fixture.trace.graph;
 const a=r.seek(2);A.equal(planMotion(g,a,null,true),null);A.equal(planMotion(g,a,0,true),null);A.equal(planMotion(g,a,2,true),null);A.equal(planMotion(g,a,1,false),null);A.equal(planMotion(g,a,1,true,0),null);
 const emit=planMotion(g,a,1,true);A.equal(emit.node,0);A.equal(emit.kind,"source");A.deepEqual(emit.edges.map(e=>[e.edge,e.item.id,e.key,e.direction]),[[0,0,"0:0","emit"]]);
 const b=r.seek(3),receive=planMotion(g,b,2,true);A.equal(receive.node,1);A.deepEqual(receive.edges.map(e=>[e.edge,e.item.id,e.key,e.direction]),[[0,0,"0:0","deliver"]]);
 const transform=r.seek(4),p=eventPresentation(g,transform);A.equal(p.kind,"derive");A.deepEqual(p.parents.map(x=>[x.id,x.local,x.retained]),[[0,1,0]]);
 A.equal(planMotion(g,r.seek(1),0,true),null);A.equal(planMotion(g,r.seek(8),7,true),null);
});
test("parent descriptions distinguish retained and historical inputs; rejected values never create edge motions",()=>{
 const graph={nodes:[n(0),{...n(1),kind:"combine"},n(2)],edges:[e(0,0,1,0,0),e(1,1,2,0,0)]};
 const emit=(step,node,item,parents)=>({step,type:"emit",node,output:0,item,parents,value:{text:String(item),data:item}});
 const events=[emit(0,0,0,[]),{step:1,type:"deliver",edge:0,item:0},emit(2,1,1,[0]),{step:3,type:"discard",node:1,item:0,reason:"filter"},emit(4,1,2,[0])];
 const r=createReplay({trace:{schemaVersion:2,graph,events,truncated:false},stdout:[],viewLines:[]});
 const a=eventPresentation(graph,r.seek(3));A.deepEqual(a.parents.map(p=>[p.id,p.local,p.retained]),[[0,1,1]]);
 const rejected=r.seek(4);A.equal(eventPresentation(graph,rejected).reason,"filter");A.equal(planMotion(graph,rejected,3,true).kind,"discard");A.equal(planMotion(graph,rejected,3,true).edges.length,0);
 const b=eventPresentation(graph,r.seek(5));A.deepEqual(b.parents.map(p=>[p.id,p.local,p.retained]),[[0,0,0]]);
});
test("fork animation follows real occurrences and is bounded without changing counts",()=>{
 const graph={nodes:Array.from({length:16},(_,i)=>n(i)),edges:Array.from({length:15},(_,i)=>e(i,0,i+1,0,0))};
 const r=createReplay({trace:{schemaVersion:2,graph,truncated:false,events:[{step:0,type:"emit",node:0,output:0,item:0,parents:[],value:{text:"x",data:"x"}}]},stdout:[],viewLines:[]});
 const snap=r.seek(1),before=structuredClone(snap);const m=planMotion(graph,snap,0,true,5000);
 A.equal(m.duration,1000);A.equal(m.edges.length,12);A.equal(new Set(m.edges.map(x=>x.key)).size,12);A.equal(snap.frame.tokens.length,15);A.deepEqual(snap,before);
});

const {detailForZoom,observedKind,groupPreview}=require("../.visual-test/semantic.js");
test("semantic zoom uses hysteresis and handles direct jumps",()=>{
 A.equal(detailForZoom(.2),"overview");A.equal(detailForZoom(.6),"grouped");A.equal(detailForZoom(1),"detail");
 A.equal(detailForZoom(.58,"overview"),"overview");A.equal(detailForZoom(.58,"grouped"),"grouped");
 A.equal(detailForZoom(.85,"grouped"),"grouped");A.equal(detailForZoom(.85,"detail"),"detail");
 A.equal(detailForZoom(.39,"detail"),"overview");A.equal(detailForZoom(1.2,"overview"),"detail");
 A.equal(detailForZoom(NaN,"grouped"),"grouped");
});
test("group counts include all occurrences, including fork copies and overflow; independent of previews",async()=>{
 const graph={nodes:[n(0),n(1),n(2)],edges:[e(0,0,1,0,0),e(1,0,2,0,0)]};
 const data=[7,7,{path:"a"},[1,2],{map:[["x",4]]},"a",true,null];
 for(const v of data)A.equal(observedKind(v),describeValue(v).kind);
 const events=Array.from({length:512},(_,item)=>({step:item,type:"emit",node:0,output:0,item,parents:[],value:{text:JSON.stringify(data[item%8]),data:data[item%8]}}));
 events.push({step:512,type:"deliver",edge:0,item:0});
 const replay=createReplay({trace:{schemaVersion:2,graph,events,truncated:false},stdout:[],viewLines:[]});
 const placement=await layoutGraph(graph),original=structuredClone(placement);
 const p=presentGraph(graph,placement.nodes,replay.seek(512).frame);
 for(const id of [0,1]){
  const edge=p.edges.get(id);A.equal(edge.pending,512);A.equal(edge.preview.length,3);
  A.equal(edge.groups.reduce((s,g)=>s+g.count,0),512);
  A.equal(edge.groups.find(g=>g.kind==="number").count,128);
  const x=groupPreview(edge.groups);A.equal(x.visible.length,3);A.equal(x.hiddenKinds,4);A.equal(x.hiddenCount,256);
  A.equal(x.visible.reduce((s,g)=>s+g.count,0)+x.hiddenCount,512);
 }
 const next=presentGraph(graph,placement.nodes,replay.seek(513).frame);
 A.equal(next.edges.get(0).groups.find(g=>g.kind==="number").count,127);
 A.equal(next.edges.get(1).groups.find(g=>g.kind==="number").count,128);
 A.deepEqual(next.nodes.get(1).groups.map(g=>[g.kind,g.count]),[["number",1]]);
 A.equal(presentGraph(graph,placement.nodes,replay.seek(0).frame).edges.get(0).groups.length,0);
 A.deepEqual(placement,original);
});


const {forkLanes,forkPath}=require("../.visual-test/fork-routing.js");
test("fork lanes are deterministic, with actual shared endpoints and distinct curves",async()=>{
 const graph={nodes:[n(0),n(1),n(2),n(3)],edges:[e(7,0,1,0,0),e(3,0,2,0,0),e(4,0,3,1,0)]};
 const layout=await layoutGraph(graph),before=structuredClone(graph);
 const lanes=forkLanes(graph,layout.nodes);
 A.equal(lanes.size,2);A.equal(lanes.has(4),false);
 A.deepEqual([...lanes].sort(),[...forkLanes({...graph,edges:[...graph.edges].reverse()},layout.nodes)].sort());
 const g={sourceX:10,sourceY:100,targetX:160,targetY:100};
 const a=forkPath(g,lanes.get(7)),b=forkPath(g,lanes.get(3));
 A.ok(a[0].startsWith("M 10 100 C ")&&a[0].endsWith("160 100"));A.ok(b[0].startsWith("M 10 100 C ")&&b[0].endsWith("160 100"));
 A.notEqual(a[0],b[0]);A.notEqual(a[2],b[2]);A.deepEqual(graph,before);
});

test("distinct output ports use separate routes without becoming copies",async()=>{
 const graph={nodes:[n(0),n(1),n(2)],edges:[e(1,0,1,0,0),e(2,0,2,1,0)]};
 const {nodes}=await layoutGraph(graph);
 const {branchLanes}=require("../.visual-test/fork-routing.js");
 const routes=branchLanes(graph,nodes);
 A.equal(forkLanes(graph,nodes).size,0);
 A.notEqual(routes.get(1).index,routes.get(2).index);
 A.deepEqual(nodes[0].outputs,[0,1]);
 for(const previous of [null,"overview","grouped","detail"])A.equal(detailForZoom(.5,previous),"overview");
});

test("remaining inputs have unknown disposition after closure, without invented discards",async()=>{
 const graph={nodes:[n(0),{...n(1),kind:"first"}],edges:[e(0,0,1,0,0)]};
 const events=[
  {type:"emit",step:0,node:0,output:0,item:0,parents:[],value:{text:"1",data:1}},
  {type:"deliver",step:1,edge:0,item:0},
  {type:"emit",step:2,node:1,output:0,item:1,parents:[0],value:{text:"1",data:1}},
  {type:"emit",step:3,node:0,output:0,item:2,parents:[],value:{text:"2",data:2}},
  {type:"deliver",step:4,edge:0,item:2},
  {type:"close",step:5,edge:0}
 ];
 const replay=createReplay({trace:{schemaVersion:2,graph,events,truncated:false}});
 const {nodes}=await layoutGraph(graph);
 for(const cursor of [5,6,5]){
  const state=presentGraph(graph,nodes,replay.seek(cursor).frame).nodes.get(1);
  A.equal(state.unresolved,cursor===6);
  A.equal(state.discarded,0);
  A.deepEqual(state.preview.map(t=>t.item),[2]);
  const inputs=replay.inspect({kind:"operator",id:1}).rows.filter(row=>row.token.place==="node");
  A.deepEqual(inputs.map(row=>row.token.item),[2]);
 }
});
