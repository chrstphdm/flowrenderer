import type { Frame, Item, TraceGraph } from "../dist/index.js";
import type { Node } from "@xyflow/svelte";
import type { Placement } from "./layout.js";
export interface NodePresentation {
  readonly placement:Placement;
  readonly kind:string; readonly line:number; readonly active:boolean;
  readonly received:number;readonly emitted:number;readonly discarded:number;readonly views:number;
  readonly waiting:number;readonly terminal:number;readonly preview:readonly Item[];
}
export type OperatorFlowNode=Node<NodePresentation & Record<string,unknown>,"operator">;
export interface EdgePresentation {readonly id:number;readonly pending:number;readonly closed:boolean;readonly preview:readonly Item[]}
export interface GraphPresentation {readonly nodes:ReadonlyMap<number,NodePresentation>;readonly edges:ReadonlyMap<number,EdgePresentation>}
const previewLimit=3;
/** Presentation only: counts are token occurrences, not unique values or tasks. */
export function presentGraph(graph:TraceGraph,placements:readonly Placement[],frame:Frame):GraphPresentation {
  const edges=new Map(graph.edges.map(e=>[e.id,{id:e.id,pending:0,closed:frame.closed.has(e.id),preview:[] as Item[]}]));
  const queues=new Map(graph.nodes.map(n=>[n.id,{waiting:0,terminal:0,preview:[] as Item[]}]));
  for(const t of frame.tokens){
    const value=frame.items.get(t.item);
    if(t.place==="edge"){
      const e=edges.get(t.edge);if(!e)throw Error("Frame contains unknown edge");
      e.pending++;if(value&&e.preview.length<previewLimit)e.preview.push(value);
    }else{
      const n=queues.get(t.node);if(!n)throw Error("Frame contains unknown node");
      if(t.place==="node"){n.waiting++;if(value&&n.preview.length<previewLimit)n.preview.push(value);}
      else if(t.place==="out")n.terminal++;
    }
  }
  const ev=frame.event;
  const active=ev&&"node" in ev?ev.node:ev&&"edge" in ev?graph.edges.find(e=>e.id===ev.edge)?.to:undefined;
  const nodes=new Map(placements.map(p=>{
    const n=graph.nodes.find(n=>n.id===p.id);if(!n)throw Error("Unknown placement");
    const counts=frame.counts[n.id]??{received:0,emitted:0,discarded:0,views:0};
    const q=queues.get(n.id)!;
    return [n.id,{placement:p,kind:n.kind,line:n.line,active:active===n.id,...counts,...q}];
  }));
  return {nodes,edges};
}
