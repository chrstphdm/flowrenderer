/* Pure presentation adapter: recorded parent IDs, local input tokens, and queue snapshots.
 * No operator is executed here; no unrecorded child, duration or key is inferred. */
(function(root){'use strict';
function describe(frame, previous){
 const e=frame.event;if(!e)return null;
 const items=frame.items, get=id=>items.get(id), output=e.type==='emit'?get(e.item):null;
 const parents=output?output.parents.map(id=>({id,data:get(id)??null,local:previous?.tokens.filter(t=>t.place==='node'&&t.node===e.node&&t.item===id).map(t=>({key:t.key,port:t.port}))??[]})):[];
 const kind=e.type==='emit'?(parents.length>1?'merge':parents.length===1?'derive':'source'):e.type;
 const retained=parents.map(p=>({...p,archived:p.local.length===0,retained:frame.tokens.some(t=>t.place==='node'&&t.node===e.node&&t.item===p.id)}));
 return {kind,event:e,output,parents:retained,item:'item' in e?get(e.item)??null:null};
}
function queues(plan,frame){
 const map=new Map();for(const t of frame.tokens){if(t.place!=='node')continue;const key=`${t.node}:${t.port??0}`;if(!map.has(key))map.set(key,{node:t.node,port:t.port??0,items:[]});map.get(key).items.push(t)}
 return [...map.values()].sort((a,b)=>a.node-b.node||a.port-b.port).map(q=>({...q,count:q.items.length,closed:plan.edges.filter(e=>e.to===q.node&&e.port===q.port).every(e=>frame.closed.has(e.id))}));
}
function lineage(frame,id){const ancestors=new Set(),pending=[id];while(pending.length){const i=pending.pop();for(const p of frame.items.get(i)?.parents??[]){if(p===id||ancestors.has(p))continue;ancestors.add(p);pending.push(p)}}return ancestors;}
const api={describe,queues,lineage};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FlowTransitions=api;
})(globalThis);
