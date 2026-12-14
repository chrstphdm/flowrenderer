<script lang="ts">
  import { SvelteFlow, Background, Controls } from "@xyflow/svelte";
  import "@xyflow/svelte/dist/style.css";
  import type { ReplaySnapshot, TraceGraph } from "../dist/index.js";
  import ChannelEdge from "./ChannelEdge.svelte";
  import TokenChip from "./TokenChip.svelte";
  import OperatorNode from "./OperatorNode.svelte";
  import { layoutGraph,nodeId,portId,type FlowPlacement } from "./layout.js";
  import { presentGraph } from "./model.js";
  import type { OperatorFlowNode, ChannelFlowEdge, TokenSelect } from "./xyflow-types.js";
  interface Props {graph:TraceGraph;snapshot:ReplaySnapshot;onNodeSelect?:(id:number)=>void;onEdgeSelect?:(id:number)=>void;onTokenSelect?:TokenSelect}
  let {graph,snapshot,onNodeSelect,onEdgeSelect,onTokenSelect}:Props=$props();
  let resolved=$state.raw<{graph:TraceGraph;placement:FlowPlacement}|null>(null);
  let placement=$derived(resolved?.graph===graph?resolved.placement:null);
  let failure=$state("");
  let generation=$state(0);
  // Only the graph reference is tracked. Host must keep it stable during one replay.
  $effect(()=>{
    const input=graph;
    resolved=null;failure="";
    let cancelled=false;
    layoutGraph(input).then(result=>{if(!cancelled){resolved={graph:input,placement:result};generation++;}},error=>{if(!cancelled)failure=String(error);});
    return ()=>{cancelled=true;};
  });
  let presentation=$derived(placement?presentGraph(graph,placement.nodes,snapshot.frame):null);
  const nodeTypes={operator:OperatorNode};
  const edgeTypes={channel:ChannelEdge};
  let nodes:OperatorFlowNode[]=$derived(placement?.nodes.map(p=>({id:nodeId(p.id),type:"operator",position:{x:p.x,y:p.y},width:p.width,height:p.height,data:{...presentation!.nodes.get(p.id)!,onTokenSelect},draggable:false,connectable:false,deletable:false,ariaLabel:"Operator "+presentation!.nodes.get(p.id)!.kind}))??[]);
  let edges:ChannelFlowEdge[]=$derived(placement?graph.edges.map(e=>{
    const state=presentation!.edges.get(e.id)!;
    return {id:"edge:"+e.id,source:nodeId(e.from),target:nodeId(e.to),sourceHandle:portId(e.from,"out",e.output),targetHandle:portId(e.to,"in",e.port),type:"channel",data:{...state,onTokenSelect},
      label:(state.closed?"Closed":"Open")+" · "+state.pending,animated:false,deletable:false,
      style:"stroke:"+(state.closed?"#82918a":"#477eaa")+";stroke-width:"+(2+Math.min(4,Math.log2(1+state.pending)))+(state.closed?";stroke-dasharray:5 4":""),
      ariaLabel:"Channel "+(e.name??e.id)+", "+state.pending+" pending, "+(state.closed?"closed":"open")};
  }):[]);
</script>
<div class="flow-view" aria-label="Recorded Nextflow workflow">
  {#if failure}<p role="alert">Layout unavailable: {failure}</p>
  {:else if !placement}<p role="status">Preparing graph…</p>
  {:else if !nodes.length}<p>No graph nodes in this trace. Recorded console output remains available to the host.</p>
  {:else}
    {#key generation}
      <SvelteFlow {nodes} {edges} {nodeTypes} {edgeTypes} fitView minZoom={0.15} maxZoom={2} nodesDraggable={false} nodesConnectable={false} deleteKey={null}
        onnodeclick={({node})=>onNodeSelect?.(Number(node.id.slice(5)))}
        onedgeclick={({edge})=>onEdgeSelect?.(Number(edge.id.slice(5)))}>
        <Background/>
        <Controls showLock={false}/>
      </SvelteFlow>
    {/key}
  {/if}
</div>
<!-- Accessible inspection and selection independent of the canvas keyboard support. -->
<details class="text-view">
  <summary>Workflow details · {graph.nodes.length} operators · {graph.edges.length} channels</summary>
  <ul>{#each graph.nodes as n (n.id)}
    {@const s=presentation?.nodes.get(n.id)}
    <li><button type="button" onclick={()=>onNodeSelect?.(n.id)}>{n.kind} · line {n.line}</button>{#if s} · received {s.received}, emitted {s.emitted}, rejected {s.discarded}, waiting {s.waiting}<span class="text-tokens">{#each s.preview as token (token.key)}<TokenChip {token} onSelect={onTokenSelect}/>{/each}{#if s.waiting>s.preview.length} +{s.waiting-s.preview.length} more{/if}</span>{/if}</li>
  {/each}</ul>
  <ul>{#each graph.edges as e (e.id)}
    {@const s=presentation?.edges.get(e.id)}
    <li><button type="button" onclick={()=>onEdgeSelect?.(e.id)}>Channel {e.name??e.id}: {e.from}:{e.output} → {e.to}:{e.port}</button>{#if s} · {s.closed?"closed":"open"}, {s.pending} pending<span class="text-tokens">{#each s.preview as token (token.key)}<TokenChip {token} onSelect={onTokenSelect}/>{/each}{#if s.pending>s.preview.length} +{s.pending-s.preview.length} more{/if}</span>{/if}</li>
  {/each}</ul>
</details>
<style>
  .flow-view{width:100%;height:100%;min-height:280px;background:#f3f6f3;color:#263c35;position:relative}
  .flow-view>p{padding:1rem;font:14px system-ui}.text-view{font:13px system-ui;padding:.5rem;color:inherit}.text-view button{font:inherit;cursor:pointer}.text-view li{margin:.25rem 0}.text-view summary{cursor:pointer}.text-tokens{display:inline-flex;flex-wrap:wrap;gap:4px;margin-left:6px;vertical-align:middle}
  @media(prefers-reduced-motion:reduce){.flow-view :global(*){animation-duration:0s!important;transition-duration:0s!important}}
</style>
