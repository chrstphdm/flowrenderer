import type { TraceGraph } from "../dist/index.js";
import type { Placement } from "./layout.js";
export interface ForkLane {readonly index:number;readonly count:number}
/** The output port is shared in the trace; lanes are visual, never new channels or ports. */
export function forkLanes(graph:TraceGraph,placements:readonly Placement[]):ReadonlyMap<number,ForkLane>{
 return lanes(graph,placements,e=>e.from+":"+e.output);
}
/** Route distinct outputs too, but never label them as copies of the same output. */
export function branchLanes(graph:TraceGraph,placements:readonly Placement[]){
 return lanes(graph,placements,e=>String(e.from));
}
function lanes(graph:TraceGraph,placements:readonly Placement[],keyOf:(e:TraceGraph["edges"][number])=>string){
 const byId=new Map(placements.map(p=>[p.id,p]));
 const groups=new Map<string,TraceGraph["edges"][number][]>();
 for(const e of graph.edges){const key=keyOf(e);const g=groups.get(key)??[];g.push(e);groups.set(key,g);}
 const result=new Map<number,ForkLane>();
 const targetY=(e:TraceGraph["edges"][number])=>{const p=byId.get(e.to);if(!p)throw Error("Missing placement "+e.to);return p.y+p.height/2+(p.inputs.indexOf(e.port)-(p.inputs.length-1)/2)*24;};
 for(const group of groups.values())if(group.length>1){
  group.sort((a,b)=>targetY(a)-targetY(b)||a.id-b.id);
  group.forEach((e,index)=>result.set(e.id,{index,count:group.length}));
 }
 return result;
}
export interface EdgeGeometry {readonly sourceX:number;readonly sourceY:number;readonly targetX:number;readonly targetY:number}
export function forkPath(g:EdgeGeometry,lane:ForkLane):readonly [string,number,number]{
 const {sourceX:sx,sourceY:sy,targetX:tx,targetY:ty}=g;
 const gap=tx-sx;
 // In the normal left-to-right layout, diverge immediately from the real output.
 // A bounded lane offset also distinguishes branches with coincident target heights.
 const spread=(lane.index-(lane.count-1)/2)*Math.min(34,160/Math.max(1,lane.count-1));
 const c1x=sx+gap*.28,c1y=sy+(ty-sy)*.72+spread;
 const c2x=sx+gap*.68,c2y=ty+spread;
 const t=.53,u=1-t;
 const x=u*u*u*sx+3*u*u*t*c1x+3*u*t*t*c2x+t*t*t*tx;
 const y=u*u*u*sy+3*u*u*t*c1y+3*u*t*t*c2y+t*t*t*ty;
 return ["M "+sx+" "+sy+" C "+c1x+" "+c1y+", "+c2x+" "+c2y+", "+tx+" "+ty,x,y];
}
