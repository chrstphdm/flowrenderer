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
  import { branchLanes,forkLanes } from "./fork-routing.js";
  import { presentGraph } from "./model.js";
  import { eventPresentation,planMotion,type StepMotion } from "./motion.js";
  import { describeValue } from "./values.js";
  import type { OperatorFlowNode, ChannelFlowEdge, TokenSelect } from "./xyflow-types.js";
  interface Props {lang?:"fr"|"en";graph:TraceGraph;snapshot:ReplaySnapshot;onNodeSelect?:(id:number)=>void;onEdgeSelect?:(id:number)=>void;onTokenSelect?:TokenSelect;animateStep?:boolean;motionDurationMs?:number;detailMode?:DetailMode}
  let {lang="en",graph,snapshot,onNodeSelect,onEdgeSelect,onTokenSelect,animateStep=false,motionDurationMs=320,detailMode="auto"}:Props=$props();
  let fr=$derived(lang==="fr");
  let width=$state(0),height=$state(0);
  let channel=$derived(fr?"Canal ":"Channel ");
  let controls=$derived(fr?{
    "controls.ariaLabel":"Commandes du graphe",
    "controls.zoomIn.ariaLabel":"Agrandir",
    "controls.zoomOut.ariaLabel":"Réduire",
    "controls.fitView.ariaLabel":"Cadrer le graphe",
    "node.a11yDescription.default":"Sélection avec Entrée ou Espace. Utilisez les détails pour ouvrir un opérateur.",
    "node.a11yDescription.keyboardDisabled":"Opérateur du graphe",
    "edge.a11yDescription.default":"Sélection avec Entrée ou Espace. Utilisez les détails pour ouvrir un canal."
  }:{});
  function status(closed:boolean){
    return closed?(fr?"Fermé":"Closed"):(fr?"Fin ?":"Close ?");
  }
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
  let event=$derived(eventPresentation(graph,snapshot,fr));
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
  let nodes:OperatorFlowNode[]=$derived(placement?.nodes.map(p=>({id:nodeId(p.id),type:"operator",position:{x:p.x,y:p.y},width:p.width,height:p.height,data:{...presentation!.nodes.get(p.id)!,fr,detail,onTokenSelect,motion:motion?.node===p.id?motion:undefined},draggable:false,connectable:false,deletable:false,ariaLabel:(fr?"Opérateur ":"Operator ")+presentation!.nodes.get(p.id)!.kind}))??[]);
  let routes=$derived(placement?branchLanes(graph,placement.nodes):null);
  let lanes=$derived(placement?forkLanes(graph,placement.nodes):null);
  let edges:ChannelFlowEdge[]=$derived(placement?graph.edges.map(e=>{
    const state=presentation!.edges.get(e.id)!;
    const copy=lanes?.get(e.id);
    const copyLabel=copy?(fr?", copie ":", copy ")+(copy.index+1)+"/"+copy.count:"";
    return {id:"edge:"+e.id,source:nodeId(e.from),target:nodeId(e.to),sourceHandle:portId(e.from,"out",e.output),targetHandle:portId(e.to,"in",e.port),type:"channel",data:{...state,fr,detail,onTokenSelect,route:routes?.get(e.id),forkLane:copy,motion:motion?motion.edges.find(m=>m.edge===e.id):undefined,motionStep:motion?.step,motionDuration:motion?.duration},
      label:status(state.closed)+" · "+state.pending,animated:false,deletable:false,
      style:"stroke:"+(state.closed?"#82918a":"#477eaa")+";stroke-width:"+(2+Math.min(4,Math.log2(1+state.pending)))+(state.closed?";stroke-dasharray:5 4":""),
      ariaLabel:channel+(e.name??e.id)+copyLabel+", "+state.pending+(fr?" en attente, ":" pending, ")+(state.closed?(fr?"fermé":"closed"):(fr?"fermeture non observée":"closure unobserved"))};
  }):[]);
</script>
<div class="flow-panel" {lang}>
  <div class="detail-indicator" aria-label={fr?"Niveau de détail":"Graph level of detail"}>{detail==="overview"?(fr?"Vue d’ensemble":"Overview"):detail==="grouped"?(fr?"Groupes":"Grouped"):"Occurrences"} · {Math.round(zoom*100)}%</div>
<div class="flow-view" bind:clientWidth={width} bind:clientHeight={height} aria-label={fr?"Workflow Nextflow enregistré":"Recorded Nextflow workflow"} data-flow-detail={detail}>
  {#if failure}<p role="alert">{fr?"Placement indisponible":"Layout unavailable"} · {failure}</p>
  {:else if !placement}<p role="status">{fr?"Préparation du graphe…":"Preparing graph…"}</p>
  {:else if !nodes.length}<p>{fr?"Aucun nœud dans cette trace. La sortie console reste disponible pour l’hôte.":"No graph nodes in this trace. Recorded console output remains available to the host."}</p>
  {:else}
    {#key generation}
      <SvelteFlow {nodes} {edges} {nodeTypes} {edgeTypes} ariaLabelConfig={controls} minZoom={0.15} maxZoom={2} nodesDraggable={false} nodesConnectable={false} deleteKey={null}
        onnodeclick={({node})=>onNodeSelect?.(Number(node.id.slice(5)))}
        onedgeclick={({edge})=>onEdgeSelect?.(Number(edge.id.slice(5)))}>
        <ZoomObserver placements={placement.nodes} {width} {height} onZoom={observeZoom}/>
        <Background/>
        <Controls showLock={false}/>
      </SvelteFlow>
    {/key}
  {/if}
</div>
<section class="event-strip" aria-label={fr?"Transition enregistrée":"Recorded transition"} data-event-kind={event?.kind??"none"}>
 {#if event}
  <strong>{fr?"Étape":"Step"} {event.step+1} · {event.text}</strong>
  <div class="event-values">
   {#each event.parents.slice(0,5) as parent,i (i)}
    <span class="parent" title={parent.item?.value.text??(fr?"Parent inconnu":"Unknown parent")}>#{parent.id} {parent.item?describeValue(parent.item.value.data,fr).text:"?"} · {parent.local===0?(fr?"historique":"historical"):parent.retained>0?parent.retained+"/"+parent.local+(fr?" en attente":" still waiting"):(fr?"hors attente":"no longer waiting")}</span>
   {/each}
   {#if event.parents.length>5}<span>+{event.parents.length-5} parents</span>{/if}
   {#if event.parents.length&&event.item}<span aria-hidden="true">→</span>{/if}
   {#if event.item}<span class="event-item" title={event.item.value.text}>#{event.item.id} · {describeValue(event.item.value.data,fr).text}</span>{/if}
  </div>
 {:else}<strong>{fr?"Aucun événement observé":"No event observed"}</strong>{/if}
 {#if snapshot.frame.truncated}<strong>{fr?"Trace tronquée":"Truncated trace"}</strong>{/if}
</section>
</div>
<!-- Accessible inspection and selection independent of the canvas keyboard support. -->
<details class="text-view" {lang}>
  <summary>{fr?"Détails du workflow":"Workflow details"} · {graph.nodes.length} {fr?"opérateurs":"operators"} · {graph.edges.length} {fr?"canaux":"channels"}</summary>
  <ul>{#each graph.nodes as n (n.id)}
    {@const s=presentation?.nodes.get(n.id)}
    <li><button type="button" onclick={()=>onNodeSelect?.(n.id)}>{n.kind} · {fr?"ligne":"line"} {n.line}</button>{#if s} · {fr?"reçus":"received"} {s.received}, {fr?"émis":"emitted"} {s.emitted}, {fr?"rejetés":"rejected"} {s.discarded-s.unmatched}{#if s.unmatched}, {fr?"sans paire":"unmatched"} {s.unmatched}{/if}, {s.unresolved?(fr?"entrées au sort inconnu":"unresolved inputs"):(fr?"en attente":"waiting")} {s.waiting}, {fr?"sans abonné":"unsubscribed"} {s.terminal}<span class="text-tokens">{#each s.preview as token (token.key)}<TokenChip {fr} {token} onSelect={onTokenSelect}/>{/each}{#if s.waiting>s.preview.length} +{s.waiting-s.preview.length} {fr?"autres":"more"}{/if}</span><GroupPreview {fr} groups={s.groups} limit={8}/>{/if}</li>
  {/each}</ul>
  <ul>{#each graph.edges as e (e.id)}
    {@const s=presentation?.edges.get(e.id)}
    <li><button type="button" onclick={()=>onEdgeSelect?.(e.id)}>{channel}{e.name??e.id}: {e.from}:{e.output} → {e.to}:{e.port}</button>{#if s} · {s.closed?(fr?"fermé":"closed"):(fr?"fermeture non observée":"closure unobserved")}, {s.pending} {fr?"en attente":"pending"}<span class="text-tokens">{#each s.preview as token (token.key)}<TokenChip {fr} {token} onSelect={onTokenSelect}/>{/each}{#if s.pending>s.preview.length} +{s.pending-s.preview.length} {fr?"autres":"more"}{/if}</span><GroupPreview {fr} groups={s.groups} limit={8}/>{/if}</li>
  {/each}</ul>
</details>
<style>
  .flow-panel{min-width:0;width:100%;height:100%;display:flex;flex-direction:column;min-height:350px}.event-strip{box-sizing:border-box;flex:0 0 74px;overflow:auto;background:#fff;border-top:1px solid #acbdb4;color:#263c35;padding:6px 10px;font:12px system-ui}.event-strip strong{display:block;overflow-wrap:anywhere}.event-values{display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin-top:4px}.parent,.event-item{background:#edf1ef;border:1px solid #acbdb4;border-radius:4px;padding:2px 4px;overflow-wrap:anywhere}.event-strip[data-event-kind="discard"]{border-left:4px solid #a34a3d}.event-item{background:#e8f1f8}
  .flow-view{width:100%;flex:1;min-height:250px;background:#f3f6f3;color:#263c35;position:relative}
  .detail-indicator{flex:0 0 auto;background:#fff;border-bottom:1px solid #acbdb4;padding:3px 7px;font:11px system-ui;text-align:right;color:#263c35}
  .flow-view>p{padding:1rem;font:14px system-ui}.text-view{font:13px system-ui;padding:.5rem;color:inherit}.text-view button{font:inherit;cursor:pointer}.text-view li{margin:.25rem 0}.text-view summary{cursor:pointer}.text-tokens{display:inline-flex;flex-wrap:wrap;gap:4px;margin-left:6px;vertical-align:middle}
  .text-view :focus-visible,.flow-view :global(:focus-visible){outline:3px solid #174b84;outline-offset:2px}
  @media(prefers-reduced-motion:reduce){.flow-view :global(*){animation-duration:0s!important;transition-duration:0s!important}}
</style>
