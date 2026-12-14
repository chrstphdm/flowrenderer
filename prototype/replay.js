/* Host-driven replay session. No DOM, timer, execution or game-specific policy. */
(function(root){'use strict';
const C=typeof module!=='undefined'&&module.exports?require('./core'):root.FlowCore;
const M=typeof module!=='undefined'&&module.exports?require('./semantics'):root.FlowSemantics;
const T=typeof module!=='undefined'&&module.exports?require('./transitions'):root.FlowTransitions;
const N=typeof module!=='undefined'&&module.exports?require('./navigation'):root.FlowNavigation;
const id=v=>Number.isSafeInteger(v)&&v>=0;
const pos=v=>Number.isSafeInteger(v)&&v>=-1;
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
function ensure(ok,message){if(!ok)throw new TypeError(message);}
function traceData(v,ancestors=new Set()){
 if(v===null||typeof v==='string'||typeof v==='boolean'||typeof v==='number'&&Number.isFinite(v))return;
 ensure(v!==null&&typeof v==='object'&&!ancestors.has(v),'Invalid or cyclic TraceData');
 ancestors.add(v);
 if(Array.isArray(v)){for(const x of v)traceData(x,ancestors);}
 else{
  ensure(record(v),'Invalid TraceData object');
  const keys=Object.keys(v);
  if(keys.length===1&&typeof v.path==='string'){}
  else if(keys.length===1&&Array.isArray(v.map)){
   for(const pair of v.map){
    ensure(Array.isArray(pair)&&pair.length===2&&(typeof pair[0]==='string'||typeof pair[0]==='boolean'||typeof pair[0]==='number'&&Number.isFinite(pair[0])),'Invalid map entry');
    traceData(pair[1],ancestors);
   }
  }else throw new TypeError('Unknown TraceData object');
 }
 ancestors.delete(v);
}
function inputBundle(input){
 ensure(record(input)&&record(input.trace),'Expected a trace bundle');
 const {trace,stdout,viewLines}=input;
 // Copy only the trace contract; host-specific callbacks and data stay outside.
 const bundle=structuredClone({trace,...(stdout===undefined?{}:{stdout}),...(viewLines===undefined?{}:{viewLines})});
 const t=bundle.trace;
 ensure(record(t.graph)&&Array.isArray(t.graph.nodes)&&Array.isArray(t.graph.edges)&&Array.isArray(t.events)&&typeof t.truncated==='boolean','Invalid trace graph or events');
 for(const n of t.graph.nodes)ensure(record(n)&&id(n.id)&&typeof n.kind==='string'&&n.kind.length>0&&pos(n.line)&&pos(n.column),'Invalid trace node');
 for(const e of t.graph.edges)ensure(record(e)&&id(e.id)&&id(e.from)&&id(e.to)&&id(e.port)&&id(e.output)&&(e.name===null||typeof e.name==='string'),'Invalid trace edge');
 for(const e of t.events)ensure(record(e),'Invalid trace event');
 M.validateBundle(bundle);
 const nodes=new Set(t.graph.nodes.map(n=>n.id)),edges=new Map(t.graph.edges.map(e=>[e.id,e])),items=new Set();
 for(const e of t.events){
  const at=' at step '+e.step;
  switch(e.type){
   case 'emit':
    ensure(nodes.has(e.node)&&id(e.output)&&id(e.item)&&!items.has(e.item)&&Array.isArray(e.parents)&&e.parents.every(p=>items.has(p))&&record(e.value)&&typeof e.value.text==='string','Invalid emission'+at);
    traceData(e.value.data);items.add(e.item);break;
   case 'deliver':ensure(edges.has(e.edge)&&items.has(e.item),'Invalid delivery'+at);break;
   case 'discard':ensure(nodes.has(e.node)&&items.has(e.item)&&typeof e.reason==='string','Invalid discard'+at);break;
   case 'view':ensure(nodes.has(e.node)&&items.has(e.item)&&id(e.index)&&id(e.stdout),'Invalid view'+at);break;
   case 'close':ensure(edges.has(e.edge),'Invalid closure'+at);break;
   case 'error':ensure(pos(e.line)&&pos(e.column)&&typeof e.message==='string','Invalid error'+at);break;
   case 'println':break; // Range and version already checked by validateBundle.
   default:throw new TypeError('Unsupported event'+at);
  }
 }
 return bundle;
}
function createReplay(input){
 const bundle=inputBundle(input),trace=bundle.trace,layout=C.layout(trace.graph);
 const info={version:C.versionOf(trace),eventCount:trace.events.length,truncated:trace.truncated};
 let frame=C.project(trace,0),previousFrame=null;
 function snapshot(){return structuredClone({frame,previousFrame,transition:T.describe(frame,previousFrame),console:M.consoleProjection(frame,bundle)});}
 function seek(cursor){
  if(!Number.isInteger(cursor)||cursor<0||cursor>info.eventCount)throw new RangeError('Cursor must be an integer event prefix in 0..'+info.eventCount);
  if(cursor!==frame.cursor){
   previousFrame=cursor===0?null:cursor===frame.cursor+1?frame:previousFrame?.cursor===cursor-1?previousFrame:C.project(trace,cursor-1);
   frame=C.project(trace,cursor);
  }
  return snapshot();
 }
 function inspect(query,offset=0,limit=20){
  if(!record(query)||!id(query.id)||!['channel','operator','rejections','history','ancestors'].includes(query.kind))throw new TypeError('Invalid inspection query');
  if(!Number.isSafeInteger(offset)||offset<0||!Number.isSafeInteger(limit)||limit<1||limit>100)throw new RangeError('Inspection offset must be nonnegative and limit 1..100');
  const {kind,id:target}=query;
  if(kind==='channel'&&!trace.graph.edges.some(e=>e.id===target))throw new RangeError('Unknown channel');
  if((kind==='operator'||kind==='rejections')&&!trace.graph.nodes.some(n=>n.id===target))throw new RangeError('Unknown operator');
  const item=kind==='history'||kind==='ancestors'?frame.items.get(target)??null:null;
  const rows=[];let total=0;
  const add=row=>{if(total>=offset&&rows.length<limit)rows.push(row);total++;};
  if(kind==='channel'||kind==='operator'){
   for(const t of frame.tokens)if(kind==='channel'?t.place==='edge'&&t.edge===target:(t.place==='node'||t.place==='out')&&t.node===target)add({kind:'token',token:t});
  }else if(kind==='rejections'){
   for(const e of frame.rejections)if(e.node===target)add({kind:'event',event:e,item:frame.items.get(e.item)});
  }else if(item&&kind==='history'){
   for(let i=0;i<frame.cursor;i++){
    const e=trace.events[i];if('item'in e&&e.item===target)add({kind:'event',event:e,item});
   }
  }else if(item&&kind==='ancestors'){
   const seen=new Set([target]),queue=[];
   const enqueue=ids=>{for(const n of ids)if(!seen.has(n)){seen.add(n);queue.push(n);}};
   enqueue(item.parents);
   for(let i=0;i<queue.length;i++){const parent=frame.items.get(queue[i]);if(parent){add({kind:'ancestor',item:parent});enqueue(parent.parents);}}
  }
  return structuredClone({cursor:frame.cursor,query:{kind,id:target},total,offset,limit,item,rows});
 }
 return Object.freeze({
  inspect,
  getInfo:()=>({...info}),
  getCursor:()=>frame.cursor,
  getLayout:()=>structuredClone(layout),
  getSnapshot:snapshot,seek,
  getPositions(mode='detail'){
   if(!['detail','compact','overview'].includes(mode))throw new RangeError('Unknown detail mode');
   return structuredClone(C.positions(layout,frame,mode));
  },
  getQueues:()=>structuredClone(T.queues(layout,frame)),
  getDependencies:node=>structuredClone(N.dependencies(layout,node)),
  getLineage:item=>new Set(T.lineage(frame,item)),
  getEdgeStats:()=>structuredClone(N.edgeStats(layout,frame))
 });
}
const api={createReplay};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FlowReplay=api;
})(globalThis);
