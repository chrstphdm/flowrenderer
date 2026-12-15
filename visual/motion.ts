import type { Item, ReplaySnapshot, TraceGraph, TraceEvent } from "../dist/index.js";
export interface EdgeMotion {readonly edge:number;readonly item:Item;readonly key:string;readonly direction:"emit"|"deliver"}
export interface ParentPresentation {readonly id:number;readonly item:Item|null;readonly local:number;readonly retained:number}
export interface EventPresentation {
 readonly step:number;readonly kind:string;readonly node:number|null;readonly item:Item|null;
 readonly parents:readonly ParentPresentation[];readonly reason:string|null;readonly text:string;
}
export interface StepMotion {
 readonly step:number;readonly duration:number;readonly kind:string;readonly node:number|null;readonly edges:readonly EdgeMotion[];
}
const maxEdges=12;
export function eventPresentation(graph:TraceGraph,snapshot:ReplaySnapshot,fr=false):EventPresentation|null {
 const e=snapshot.frame.event,t=snapshot.transition;if(!e||!t)return null;
 const node="node" in e?e.node:"edge" in e?graph.edges.find(x=>x.id===e.edge)?.to??null:null;
 const operator=graph.nodes.find(n=>n.id===node)?.kind??(fr?"Opérateur":"Operator");
 const waiting=new Set(snapshot.frame.tokens.filter(x=>x.place==="node"&&x.node===node).map(x=>x.key));
 const parents=t.parents.map(p=>({id:p.id,item:p.data,local:p.local.length,retained:p.local.filter(x=>waiting.has(x.key)).length}));
 let text:string;
 if(fr)switch(e.type){
  case "emit":text=operator+" · Émission"+(parents.length?" · parents enregistrés : "+parents.length:"");break;
  case "deliver":text=operator+" · Réception sur le canal "+e.edge;break;
  case "discard":text=operator+" · "+(e.reason==="join-unmatched"?"Sans paire":"Rejet")+" · "+e.reason;break;
  case "view":text=operator+" · Sortie console enregistrée";break;
  case "println":text="println · Sortie console enregistrée";break;
  case "close":text="Canal "+e.edge+" · Fermé";break;
  case "error":text="Erreur enregistrée · "+e.message;break;
 }else switch(e.type){
  case "emit":text=operator+" · "+(parents.length>1?"Emit from "+parents.length+" recorded parents":parents.length===1?"Emit from recorded parent":"Emit value");break;
  case "deliver":text=operator+" · Receive on channel "+e.edge;break;
  case "discard":text=operator+(e.reason==="join-unmatched"?" · Unmatched: ":" · Reject: ")+e.reason;break;
  case "view":text=operator+" · Recorded console output";break;
  case "println":text="println · Recorded console output";break;
  case "close":text="Channel "+e.edge+" · Closed";break;
  case "error":text="Recorded error · "+e.message;break;
 }
 return {step:e.step,kind:t.kind,node,item:t.output??t.item,parents,reason:e.type==="discard"?e.reason:null,text};
}
/** A visual cue only. The caller must pass the previously displayed cursor, not the trace prefix. */
export function planMotion(graph:TraceGraph,snapshot:ReplaySnapshot,displayedCursor:number|null,enabled:boolean,durationMs=320):StepMotion|null{
 const f=snapshot.frame,p=snapshot.previousFrame,e=f.event;
 if(!enabled||displayedCursor===null||f.cursor!==displayedCursor+1||!p||p.cursor!==displayedCursor||!e||!Number.isFinite(durationMs)||durationMs<=0)return null;
 const info=eventPresentation(graph,snapshot);if(!info)return null;
 const duration=Math.min(1000,Math.max(1,durationMs)),edges:EdgeMotion[]=[];
 const before=new Set(p.tokens.map(t=>t.key));
 if(e.type==="emit"){
  const links=new Set(graph.edges.filter(x=>x.from===e.node&&x.output===e.output).map(x=>x.id));
  for(const t of f.tokens)if(t.place==="edge"&&t.item===e.item&&links.has(t.edge)&&!before.has(t.key)&&edges.length<maxEdges)edges.push({edge:t.edge,item:t.data,key:t.key,direction:"emit"});
 }else if(e.type==="deliver"){
  const link=graph.edges.find(x=>x.id===e.edge),prior=p.tokens.find(t=>t.place==="edge"&&t.edge===e.edge&&t.item===e.item);
  if(link&&prior&&f.tokens.some(t=>t.place==="node"&&t.node===link.to&&t.port===link.port&&t.key===prior.key))edges.push({edge:e.edge,item:prior.data,key:prior.key,direction:"deliver"});
 }
 if(e.type==="println"||e.type==="error"||e.type==="close")return null;
 return {step:e.step,duration,kind:info.kind,node:info.node,edges};
}
