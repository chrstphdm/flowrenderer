<script lang="ts">
  import { onMount } from "svelte";
  import { SvelteFlow, Background, Controls } from "@xyflow/svelte";
  import "@xyflow/svelte/dist/style.css";
  import type { ReplaySnapshot, TraceGraph } from "../dist/index.js";
  import ChannelEdge from "./ChannelEdge.svelte";
  import TokenChip from "./TokenChip.svelte";
  import GroupPreview from "./GroupPreview.svelte";
  import ZoomObserver from "./ZoomObserver.svelte";
  import {detailForZoom,type DetailMode,type DetailLevel} from "./semantic.js";
  import OperatorNode from "./OperatorNode.svelte";
  import { layoutGraph,nodeId,portId,type FlowPlacement } from "./layout.js";
  import { forkLanes } from "./fork-routing.js";
  import { presentGraph } from "./model.js";
  import { eventPresentation,planMotion,type StepMotion } from "./motion.js";
  import { describeValue } from "./values.js";
  import type { OperatorFlowNode, ChannelFlowEdge, TokenSelect } from "./xyflow-types.js";
  interface Props {graph:TraceGraph;snapshot:ReplaySnapshot;onNodeSelect?:(id:number)=>void;onEdgeSelect?:(id:number)=>void;onTokenSelect?:TokenSelect;animateStep?:boolean;motionDurationMs?:number;detailMode?:DetailMode}
  let {graph,snapshot,onNodeSelect,onEdgeSelect,onTokenSelect,animateStep=false,motionDurationMs=320,detailMode="auto"}:Props=$props();
  let resolved=$state.raw<{graph:TraceGraph;placement:FlowPlacement}|null>(null);
  let placement=$derived(resolved?.graph===graph?resolved.placement:null);
  let failure=$state("");
  let generation=$state(0);
  let automatic=$state<DetailLevel|null>(null);
  let zoom=$state(1);
  let detail=$derived(detailMode==="auto"?automatic??"detail":detailMode);
  function observeZoom(value:number){zoom=value;automatic=detailForZoom(value,automatic);}

  // Only the graph reference is tracked. Host must keep it stable during one replay.
  $effect(()=>{
    const input=graph;
    resolved=null;failure="";automatic=null;zoom=1;
    let cancelled=false;
    layoutGraph(input).then(result=>{if(!cancelled){resolved={graph:input,placement:result};generation++;}},error=>{if(!cancelled)failure=String(error);});
    return ()=>{cancelled=true;};
  });
  let presentation=$derived(placement?presentGraph(graph,placement.nodes,snapshot.frame):null);
  let event=$derived(eventPresentation(graph,snapshot));
  let motion=$state.raw<StepMotion|null>(null);
  let reduced=$state(true);
  onMount(()=>{
    const media=window.matchMedia("(prefers-reduced-motion: reduce)");
    const update=()=>{reduced=media.matches;};
    update();media.addEventListener("change",update);
    return ()=>media.removeEventListener("change",update);
  });
  let seenGraph:TraceGraph|null=null,seenCursor:number|null=null;
  $effect(()=>{
    const g=graph,s=snapshot,ready=placement!==null,enabled=animateStep&&!reduced&&ready,duration=motionDurationMs;
    motion=planMotion(g,s,seenGraph===g?seenCursor:null,enabled,duration);
    seenGraph=g;seenCursor=s.frame.cursor;
  });
  const nodeTypes={operator:OperatorNode};
  const edgeTypes={channel:ChannelEdge};
  let nodes:OperatorFlowNode[]=$derived(placement?.nodes.map(p=>({id:nodeId(p.id),type:"operator",position:{x:p.x,y:p.y},width:p.width,height:p.height,data:{...presentation!.nodes.get(p.id)!,detail,onTokenSelect,motion:motion?.node===p.id?motion:undefined},draggable:false,connectable:false,deletable:false,ariaLabel:"Operator "+presentation!.nodes.get(p.id)!.kind}))??[]);
  let lanes=$derived(placement?forkLanes(graph,placement.nodes):null);
  let edges:ChannelFlowEdge[]=$derived(placement?graph.edges.map(e=>{
    const state=presentation!.edges.get(e.id)!;
    return {id:"edge:"+e.id,source:nodeId(e.from),target:nodeId(e.to),sourceHandle:portId(e.from,"out",e.output),targetHandle:portId(e.to,"in",e.port),type:"channel",data:{...state,detail,onTokenSelect,forkLane:lanes?.get(e.id),motion:motion?motion.edges.find(m=>m.edge===e.id):undefined,motionStep:motion?.step,motionDuration:motion?.duration},
      label:(state.closed?"Closed":"Open")+" · "+state.pending,animated:false,deletable:false,
      style:"stroke:"+(state.closed?"#82918a":"#477eaa")+";stroke-width:"+(2+Math.min(4,Math.log2(1+state.pending)))+(state.closed?";stroke-dasharray:5 4":""),
      ariaLabel:"Channel "+(e.name??e.id)+", "+state.pending+" pending, "+(state.closed?"closed":"open")};
  }):[]);
</script>
<div class="flow-panel">
  <div class="detail-indicator" aria-label="Graph level of detail">{detail==="overview"?"Overview":detail==="grouped"?"Grouped":"Occurrences"} · {Math.round(zoom*100)}%</div>
<div class="flow-view" aria-label="Recorded Nextflow workflow" data-flow-detail={detail}>
  {#if failure}<p role="alert">Layout unavailable: {failure}</p>
  {:else if !placement}<p role="status">Preparing graph…</p>
  {:else if !nodes.length}<p>No graph nodes in this trace. Recorded console output remains available to the host.</p>
  {:else}
    {#key generation}
      <SvelteFlow {nodes} {edges} {nodeTypes} {edgeTypes} fitView minZoom={0.15} maxZoom={2} nodesDraggable={false} nodesConnectable={false} deleteKey={null}
        onnodeclick={({node})=>onNodeSelect?.(Number(node.id.slice(5)))}
        onedgeclick={({edge})=>onEdgeSelect?.(Number(edge.id.slice(5)))}>
        <ZoomObserver onZoom={observeZoom}/>
        <Background/>
        <Controls showLock={false}/>
      </SvelteFlow>
    {/key}
  {/if}
</div>
<section class="event-strip" aria-label="Recorded transition" data-event-kind={event?.kind??"none"}>
 {#if event}
  <strong>Step {event.step+1} · {event.text}</strong>
  <div class="event-values">
   {#each event.parents.slice(0,5) as parent,i (i)}
    <span class="parent" title={parent.item?.value.text??"Unknown parent"}>#{parent.id} {parent.item?describeValue(parent.item.value.data).text:"?"} · {parent.local===0?"historical":parent.retained>0?parent.retained+"/"+parent.local+" still waiting":"no longer waiting"}</span>
   {/each}
   {#if event.parents.length>5}<span>+{event.parents.length-5} parents</span>{/if}
   {#if event.parents.length&&event.item}<span aria-hidden="true">→</span>{/if}
   {#if event.item}<span class="event-item" title={event.item.value.text}>#{event.item.id} · {describeValue(event.item.value.data).text}</span>{/if}
  </div>
 {:else}<strong>No event observed</strong>{/if}
</section>
</div>
<!-- Accessible inspection and selection independent of the canvas keyboard support. -->
<details class="text-view">
  <summary>Workflow details · {graph.nodes.length} operators · {graph.edges.length} channels</summary>
  <ul>{#each graph.nodes as n (n.id)}
    {@const s=presentation?.nodes.get(n.id)}
    <li><button type="button" onclick={()=>onNodeSelect?.(n.id)}>{n.kind} · line {n.line}</button>{#if s} · received {s.received}, emitted {s.emitted}, rejected {s.discarded}, waiting {s.waiting}<span class="text-tokens">{#each s.preview as token (token.key)}<TokenChip {token} onSelect={onTokenSelect}/>{/each}{#if s.waiting>s.preview.length} +{s.waiting-s.preview.length} more{/if}</span><GroupPreview groups={s.groups} limit={8}/>{/if}</li>
  {/each}</ul>
  <ul>{#each graph.edges as e (e.id)}
    {@const s=presentation?.edges.get(e.id)}
    <li><button type="button" onclick={()=>onEdgeSelect?.(e.id)}>Channel {e.name??e.id}: {e.from}:{e.output} → {e.to}:{e.port}</button>{#if s} · {s.closed?"closed":"open"}, {s.pending} pending<span class="text-tokens">{#each s.preview as token (token.key)}<TokenChip {token} onSelect={onTokenSelect}/>{/each}{#if s.pending>s.preview.length} +{s.pending-s.preview.length} more{/if}</span><GroupPreview groups={s.groups} limit={8}/>{/if}</li>
  {/each}</ul>
</details>
<style>
  .flow-panel{width:100%;height:100%;display:flex;flex-direction:column;min-height:350px}.event-strip{box-sizing:border-box;flex:0 0 74px;overflow:auto;background:#fff;border-top:1px solid #acbdb4;color:#263c35;padding:6px 10px;font:12px system-ui}.event-strip strong{display:block;overflow-wrap:anywhere}.event-values{display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin-top:4px}.parent,.event-item{background:#edf1ef;border:1px solid #acbdb4;border-radius:4px;padding:2px 4px;overflow-wrap:anywhere}.event-strip[data-event-kind="discard"]{border-left:4px solid #a34a3d}.event-item{background:#e8f1f8}
  .flow-view{width:100%;flex:1;min-height:250px;background:#f3f6f3;color:#263c35;position:relative}
  .detail-indicator{flex:0 0 auto;background:#fff;border-bottom:1px solid #acbdb4;padding:3px 7px;font:11px system-ui;text-align:right;color:#263c35}
  .flow-view>p{padding:1rem;font:14px system-ui}.text-view{font:13px system-ui;padding:.5rem;color:inherit}.text-view button{font:inherit;cursor:pointer}.text-view li{margin:.25rem 0}.text-view summary{cursor:pointer}.text-tokens{display:inline-flex;flex-wrap:wrap;gap:4px;margin-left:6px;vertical-align:middle}
  @media(prefers-reduced-motion:reduce){.flow-view :global(*){animation-duration:0s!important;transition-duration:0s!important}}
</style>
