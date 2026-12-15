/* FlowRenderer 0.5.2 — pure presentation projection of an externally supplied trace. */
(function(root){'use strict';
const copy = x=>JSON.parse(JSON.stringify(x));
function versionOf(trace){
 const version=trace?.schemaVersion===undefined?1:trace.schemaVersion;
 if(version!==1&&version!==2)throw Error('Version de trace non prise en charge : '+String(version));
 return version;
}
function validate(trace){
 const version=versionOf(trace);
 if(!trace?.graph||!Array.isArray(trace.graph.nodes)||!Array.isArray(trace.graph.edges)||!Array.isArray(trace.events))throw Error('Trace invalide');
 const ns=new Set(), es=new Set();for(const n of trace.graph.nodes){if(ns.has(n.id))throw Error('Nœud dupliqué');ns.add(n.id)}
 for(const e of trace.graph.edges){if(es.has(e.id)||!ns.has(e.from)||!ns.has(e.to))throw Error('Lien invalide');es.add(e.id)}
 let stdout=0,viewIndex=0;
 for(const [i,e] of trace.events.entries()){
  if(e.step!==i)throw Error('Ordre des événements invalide');
  if(!['emit','deliver','discard','view','close','error',...(version===2?['println']:[])].includes(e.type))throw Error('Événement non pris en charge : '+e.type);
  if('node'in e&&!ns.has(e.node)||'edge'in e&&!es.has(e.edge))throw Error('Référence invalide');
  if(version===1&&e.type==='view'&&Object.hasOwn(e,'count'))throw Error('count requiert la trace v2');
  if(version===2&&(e.type==='view'||e.type==='println')){
   if(!Number.isSafeInteger(e.stdout)||e.stdout!==stdout||!Number.isSafeInteger(e.count)||e.count<1||!Number.isSafeInteger(stdout+e.count))throw Error('Plage stdout invalide au pas '+i);
   if(e.type==='view'&&e.index!==viewIndex++)throw Error('Index view invalide au pas '+i);
   if(e.type==='println'&&('node'in e||'item'in e||'edge'in e))throw Error('println ne référence pas de jeton ou de lien');
   stdout+=e.count;
  }
 }
 return trace;
}
function layout(graph){
 const incoming=new Map(graph.nodes.map(n=>[n.id,graph.edges.filter(e=>e.to===n.id)]));const ranks=new Map();const stack=new Set();
 function rank(id){if(ranks.has(id))return ranks.get(id);if(stack.has(id))throw Error('Graphe cyclique non pris en charge');stack.add(id);const r=Math.max(-1,...incoming.get(id).map(e=>rank(e.from)))+1;stack.delete(id);ranks.set(id,r);return r}
 graph.nodes.forEach(n=>rank(n.id));const columns=[];for(const n of graph.nodes)(columns[ranks.get(n.id)]??=[]).push(n);
 const lanes=Math.max(1,...columns.map(c=>c.length)), W=242+Math.max(0,columns.length-1)*208,H=Math.max(340,lanes*300+40);const nodes=[];
 for(const [col,group] of columns.entries()){group.sort((a,b)=>a.id-b.id);for(const [i,n] of group.entries()){const ins=graph.edges.filter(e=>e.to===n.id).map(e=>e.port),outs=graph.edges.filter(e=>e.from===n.id).map(e=>e.output);nodes.push({...n,x:86+col*208,y:H/2+(i-(group.length-1)/2)*300,inputs:[...new Set(ins)].sort((a,b)=>a-b),outputs:[...new Set(outs)].sort((a,b)=>a-b)});}}
 const at=new Map(nodes.map(n=>[n.id,n]));const portY=(n,key,list)=>n.y+(list.indexOf(key)-(list.length-1)/2)*20;
 const edges=graph.edges.map(e=>{const a=at.get(e.from),b=at.get(e.to),x1=a.x+37,y1=portY(a,e.output,a.outputs),x2=b.x-37,y2=portY(b,e.port,b.inputs),d=Math.max(30,(x2-x1)*.52);return {...e,p:[[x1,y1],[x1+d,y1],[x2-d,y2],[x2,y2]]};});return {width:W,height:H,nodes,edges};
}
function point(edge,t){const p=edge.p,u=1-t;return [0,1].map(k=>u*u*u*p[0][k]+3*u*u*t*p[1][k]+3*u*t*t*p[2][k]+t*t*t*p[3][k]);}
// Application-side replay adapter. Only consumes recorded events; never executes operators.
function project(trace, cursor){
 const schemaVersion=versionOf(trace);if(!Number.isInteger(cursor)||cursor<0||cursor>trace.events.length)throw RangeError('Curseur invalide');
 const graph=trace.graph, nodes=new Map(graph.nodes.map(n=>[n.id,n])),edges=new Map(graph.edges.map(e=>[e.id,e]));
 const counts=Object.fromEntries(graph.nodes.map(n=>[n.id,{received:0,emitted:0,discarded:0,views:0}]));const items=new Map(),tokens=new Map(),closed=new Set(),views=[],stdoutEvents=[],rejections=[];let error=null;
 for(const e of trace.events.slice(0,cursor)){
  if(e.type==='emit'){
   items.set(e.item,{id:e.item,node:e.node,value:e.value,parents:e.parents});counts[e.node].emitted++;
   if(nodes.get(e.node).kind!=='combine')for(const [k,t]of tokens)if(t.place==='node'&&t.node===e.node&&e.parents.includes(t.item))tokens.delete(k);
   const out=graph.edges.filter(l=>l.from===e.node&&l.output===e.output);
   if(out.length)for(const l of out)tokens.set(`${e.item}:${l.id}`,{key:`${e.item}:${l.id}`,item:e.item,place:'edge',edge:l.id});else tokens.set(`${e.item}:out`,{key:`${e.item}:out`,item:e.item,place:'out',node:e.node});
  }else if(e.type==='deliver'){
   const l=edges.get(e.edge);const k=`${e.item}:${e.edge}`;tokens.delete(k);tokens.set(k,{key:k,item:e.item,place:'node',node:l.to,port:l.port});counts[l.to].received++;
  }else if(e.type==='discard'){
   for(const [k,t]of tokens)if(t.place==='node'&&t.node===e.node&&t.item===e.item)tokens.delete(k);const k=`${e.item}:bin:${e.node}`;tokens.set(k+':'+e.step,{key:k+':'+e.step,item:e.item,place:'bin',node:e.node,reason:e.reason});rejections.push(e);counts[e.node].discarded++;
  }else if(e.type==='view'){counts[e.node].views++;views.push(e);stdoutEvents.push(e);}
  else if(e.type==='println'){stdoutEvents.push(e);}
  else if(e.type==='close'){closed.add(e.edge);const target=edges.get(e.edge).to;if(nodes.get(target).kind==='combine'&&graph.edges.filter(l=>l.to===target).every(l=>closed.has(l.id)))for(const [k,t]of tokens)if(t.place==='node'&&t.node===target)tokens.delete(k);}
  else if(e.type==='error')error=e;
 }
 return {cursor,schemaVersion,totalEvents:trace.events.length,truncated:trace.truncated===true,stdoutEvents,counts,items,tokens:[...tokens.values()].map(t=>({...t,...{data:items.get(t.item)}})),closed,views,rejections,error,event:trace.events[cursor-1]??null,complete:cursor===trace.events.length&&!trace.truncated&&!error};
}
function positions(plan,frame,mode="detail"){
 const result=[],groups=new Map(),at=new Map(plan.nodes.map(n=>[n.id,n])),edges=new Map(plan.edges.map(e=>[e.id,e]));
 for(const t of frame.tokens){const k=t.place==='edge'?`e:${t.edge}`:`${t.place}:${t.node}:${t.port??0}`;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(t)}
 for(const [k,ts]of groups){const t=ts[0];const compact=mode===true||mode==="overview";let max=t.place==='bin'||t.place==='out'?0:compact?0:mode==="compact"?(ts.length===1?1:0):ts.length>2?1:2;
  const pos=i=>{if(t.place==='edge')return point(edges.get(t.edge),Math.max(.24,.76-i*.52));const n=at.get(t.node);if(t.place==='bin')return[n.x,n.y+128];if(t.place==='out')return[n.x+70,n.y+85];return[n.x-8+i*60,n.y-65-(at.get(t.node).inputs.indexOf(t.port??0))*38]};
  for(let i=0;i<Math.min(max,ts.length);i++){const [x,y]=pos(i);result.push({...ts[i],x,y})}
  if(ts.length>max){const [x,y]=max===0&&t.place==='edge'?point(edges.get(t.edge),.5):pos(Math.min(max,2));result.push({key:'group:'+k,group:ts.slice(max),count:ts.length-max,x,y,place:t.place,edge:t.edge,node:t.node,port:t.port});}
 }return result;
}
const api={versionOf,validate,layout,point,project,positions};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FlowCore=api;
})(globalThis);
