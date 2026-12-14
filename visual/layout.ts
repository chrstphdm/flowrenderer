import ELK from "elkjs/lib/elk.bundled.js";
import type { ElkNode } from "elkjs/lib/elk-api.js";
import type { TraceGraph } from "../dist/index.js";

export interface Placement { readonly id:number; readonly x:number; readonly y:number; readonly width:number; readonly height:number; readonly inputs:readonly number[]; readonly outputs:readonly number[] }
export interface FlowPlacement { readonly nodes:readonly Placement[] }
export const NODE_WIDTH=188;
export const nodeId=(id:number)=>"node:"+id;
export const portId=(id:number,side:"in"|"out",port:number)=>nodeId(id)+":"+side+":"+port;
const ordered=(v:readonly number[])=>[...new Set(v)].sort((a,b)=>a-b);
/** Topology only. Never called on cursor changes. ELK positions; Svelte Flow routes edges. */
export async function layoutGraph(graph:TraceGraph):Promise<FlowPlacement>{
  if(!graph.nodes.length)return {nodes:[]};
  const nodes=[...graph.nodes].sort((a,b)=>a.id-b.id).map(n=>{
    const inputs=ordered(graph.edges.filter(e=>e.to===n.id).map(e=>e.port));
    const outputs=ordered(graph.edges.filter(e=>e.from===n.id).map(e=>e.output));
    return {id:n.id,inputs,outputs,width:NODE_WIDTH,height:Math.max(108,40+24*Math.max(inputs.length,outputs.length))};
  });
  const children:ElkNode[]=nodes.map(n=>({
    id:nodeId(n.id),width:n.width,height:n.height,
    layoutOptions:{"elk.portConstraints":"FIXED_ORDER"},
    ports:[
      ...n.inputs.map((p,i)=>({id:portId(n.id,"in",p),width:8,height:8,layoutOptions:{"elk.port.side":"WEST","elk.port.index":String(n.inputs.length-1-i)}})),
      ...n.outputs.map((p,i)=>({id:portId(n.id,"out",p),width:8,height:8,layoutOptions:{"elk.port.side":"EAST","elk.port.index":String(n.inputs.length+i)}})),
    ],
  }));
  const result=await new ELK().layout({
    id:"root",children,
    layoutOptions:{"elk.algorithm":"layered","elk.direction":"RIGHT","elk.spacing.nodeNode":"48","elk.layered.spacing.nodeNodeBetweenLayers":"110","elk.randomSeed":"1"},
    edges:[...graph.edges].sort((a,b)=>a.id-b.id).map(e=>({id:"edge:"+e.id,sources:[portId(e.from,"out",e.output)],targets:[portId(e.to,"in",e.port)]})),
  });
  const byId=new Map(result.children?.map(n=>[n.id,n]));
  return {nodes:nodes.map(n=>{
    const at=byId.get(nodeId(n.id));
    if(!at||!Number.isFinite(at.x)||!Number.isFinite(at.y))throw Error("ELK omitted node "+n.id);
    return {...n,x:at.x!,y:at.y!};
  })};
}
