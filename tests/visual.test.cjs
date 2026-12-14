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
