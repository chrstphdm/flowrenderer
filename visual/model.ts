import type { Frame, Token, TraceGraph } from "../dist/index.js";
import type { Placement } from "./layout.js";
import { PREVIEW_LIMIT } from "./values.js";
import { addOccurrence,valueGroups,type KindCounts,type ValueGroup } from "./semantic.js";
export interface NodePresentation {
  readonly placement:Placement;
  readonly kind:string; readonly line:number; readonly active:boolean;
  readonly received:number;readonly emitted:number;readonly discarded:number;readonly views:number;
  readonly unresolved:boolean;readonly waiting:number;readonly terminal:number;readonly preview:readonly Token[];readonly groups:readonly ValueGroup[];
  readonly unmatched:number;
  readonly currentRejection: {readonly item:number;readonly text:string;readonly reason:string}|null;
}
export interface EdgePresentation {readonly id:number;readonly name:string|null;readonly pending:number;readonly closed:boolean;readonly preview:readonly Token[];readonly groups:readonly ValueGroup[]}
export interface GraphPresentation {readonly nodes:ReadonlyMap<number,NodePresentation>;readonly edges:ReadonlyMap<number,EdgePresentation>}
/** Presentation only: counts are token occurrences, not unique values or tasks. */
export function presentGraph(graph:TraceGraph,placements:readonly Placement[],frame:Frame):GraphPresentation {
  const edges=new Map(graph.edges.map(e=>[e.id,{id:e.id,name:e.name??null,pending:0,closed:frame.closed.has(e.id),preview:[] as Token[],kinds:new Map() as KindCounts}]));
  const queues=new Map(graph.nodes.map(n=>[n.id,{waiting:0,terminal:0,preview:[] as Token[],kinds:new Map() as KindCounts}]));
  for(const t of frame.tokens){
    if(!frame.items.has(t.item))throw Error("Frame contains unknown item");
    if(t.place==="edge"){
      const e=edges.get(t.edge);if(!e)throw Error("Frame contains unknown edge");
      e.pending++;addOccurrence(e.kinds,t.data.value.data);if(e.preview.length<PREVIEW_LIMIT)e.preview.push(t);
    }else{
      const n=queues.get(t.node);if(!n)throw Error("Frame contains unknown node");
      if(t.place==="node"){n.waiting++;addOccurrence(n.kinds,t.data.value.data);if(n.preview.length<PREVIEW_LIMIT)n.preview.push(t);}
      else if(t.place==="out")n.terminal++;
    }
  }
  const unmatched=new Map<number,number>();
  for(const event of frame.rejections)if(event.reason==="join-unmatched"){
    unmatched.set(event.node,(unmatched.get(event.node)??0)+1);
  }
  // There is no release event for every input. Keep the occurrences inspectable
  // without asserting that work is still pending once all inputs have closed.
  const unclosedTargets=new Set(graph.edges.filter(e=>!frame.closed.has(e.id)).map(e=>e.to));
  const ev=frame.event;
  const active=ev&&"node" in ev?ev.node:ev&&"edge" in ev?graph.edges.find(e=>e.id===ev.edge)?.to:undefined;
  const nodes=new Map(placements.map(p=>{
    const n=graph.nodes.find(n=>n.id===p.id);if(!n)throw Error("Unknown placement");
    const counts=frame.counts[n.id]??{received:0,emitted:0,discarded:0,views:0};
    const {kinds,...q}=queues.get(n.id)!;
    const currentRejection=ev?.type==="discard"&&ev.node===n.id?{item:ev.item,text:frame.items.get(ev.item)?.value.text??"Unknown value",reason:ev.reason}:null;
    const unresolved=q.waiting>0&&(!unclosedTargets.has(n.id)||frame.error!==null||
      (frame.truncated&&frame.cursor===frame.totalEvents));
    return [n.id,{placement:p,unresolved,kind:n.kind,line:n.line,active:active===n.id,...counts,unmatched:unmatched.get(n.id)??0,...q,groups:valueGroups(kinds),currentRejection}];
  }));
  return {nodes,edges:new Map([...edges].map(([id,{kinds,...state}])=>[id,{...state,groups:valueGroups(kinds)}]))};
}
