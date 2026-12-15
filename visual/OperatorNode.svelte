<script lang="ts">
  import { Handle, Position, type NodeProps } from "@xyflow/svelte";
  import type { OperatorFlowNode } from "./xyflow-types.js";
  import { portId } from "./layout.js";
  import TokenChip from "./TokenChip.svelte";
  import GroupPreview from "./GroupPreview.svelte";
  import { operatorIcon } from "./icons.js";
  let {data}:NodeProps<OperatorFlowNode>=$props();
  let p=$derived(data.placement);
  let fr=$derived(data.fr);
  let icon=$derived(operatorIcon(data.kind));
  const top=(i:number,n:number)=>p.height/2+(i-(n-1)/2)*24;
</script>
<div class="card" data-node-detail={data.detail} class:active={data.active} style:height={p.height+"px"} style:width={p.width+"px"}>
  {#if data.motion}
    {#key data.motion.step}<span class="event-pulse" class:rejected={data.motion.kind==="discard"} data-node-motion={data.motion.kind} aria-hidden="true" style:--duration={data.motion.duration+"ms"}></span>{/key}
  {/if}
  {#each p.inputs as port,i (port)}
    <Handle type="target" position={Position.Left} id={portId(p.id,"in",port)} style={"top:"+top(i,p.inputs.length)+"px"} isConnectable={false}/>
  {/each}
  {#each p.outputs as port,i (port)}
    <Handle type="source" position={Position.Right} id={portId(p.id,"out",port)} style={"top:"+top(i,p.outputs.length)+"px"} isConnectable={false}/>
  {/each}
  <div class="head"><svg viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges">{@html icon}</svg><div class="name"><strong>{data.kind}</strong>{#if data.detail!=="overview"}<small>{fr?"Ligne":"Line"} {data.line}{data.active?(fr?" · actif":" · current event"):""}</small>{/if}</div></div>
  <div class="counts"><span>{fr?"Reçus":"Received"} {data.received}</span><span>{fr?"Émis":"Emitted"} {data.emitted}</span></div>
  {#if data.waiting||data.terminal}
   <div class="bottom">
    {#if data.waiting}<span>{data.unresolved?(fr?"Sort inconnu":"Unresolved"):(fr?"En attente":"Waiting")} {data.waiting}</span>{/if}
    {#if data.terminal}<span>{fr?"Sans abonné":"Unsubscribed"} {data.terminal}</span>{/if}
   </div>
  {/if}
  {#if data.discarded>0}
    <div class="rejection-history" data-rejection-node={p.id} title={data.currentRejection?data.currentRejection.reason+" · "+data.currentRejection.text:(fr?"Historique des éléments écartés":"Discard history")}>
      {#if data.unmatched}× {data.unmatched} {fr?"sans paire":"unmatched"}{/if}
      {#if data.discarded>data.unmatched}× {data.discarded-data.unmatched} {fr?(data.discarded-data.unmatched===1?"rejeté":"rejetés"):"rejected"}{/if}
      {#if data.currentRejection}<span class="rejected-value" data-rejected-item={data.currentRejection.item}> · {data.currentRejection.text}</span>{/if}
    </div>
  {/if}
  {#if data.detail==="detail"}
  {#if data.preview.length}<div class="queue-preview">{#each data.preview as token (token.key)}<TokenChip {fr} {token} onSelect={data.onTokenSelect} compact/>{/each}</div>{/if}
  {#if data.waiting>data.preview.length}<div class="overflow">+{data.waiting-data.preview.length} {fr?"autres":"more"}</div>{/if}
  {:else if data.detail==="grouped"}<GroupPreview {fr} groups={data.groups} compact/>{/if}
</div>
<style>
  .card{position:relative;box-sizing:border-box;background:#fff;color:#243942;border:1px solid #81948e;border-radius:9px;padding:8px 10px;overflow:visible;font:12px system-ui,sans-serif;box-shadow:0 2px 6px #263e3718}
  .card.active{outline:2px solid #397761;outline-offset:2px}
  .head{display:flex;align-items:center;gap:8px;min-width:0}.head svg{width:32px;height:32px;flex-shrink:0}.name{display:grid;min-width:0}.name strong{font:600 14px ui-monospace,monospace;overflow:hidden;text-overflow:ellipsis}.name small{font-size:10px;color:#51645e}
  .counts,.bottom{display:flex;justify-content:space-between;gap:4px;margin-top:6px;white-space:nowrap;font-variant-numeric:tabular-nums}.counts span{background:#edf1ef;border-radius:3px;padding:2px 4px}.bottom{font-size:10px;color:#425650}
.card[data-node-detail="grouped"] .name strong{font-size:19px}
 .card[data-node-detail="grouped"] .counts,.card[data-node-detail="grouped"] .bottom,.card[data-node-detail="grouped"] .rejection-history{font-size:15px;margin-top:3px}
 .card[data-node-detail="grouped"] .name small{font-size:13px}
 .card[data-node-detail="overview"]{display:flex;flex-direction:column;justify-content:center;gap:3px;padding:4px}
 .card[data-node-detail="overview"] .name strong{font-size:24px}
 .card[data-node-detail="overview"] .counts,.card[data-node-detail="overview"] .bottom,.card[data-node-detail="overview"] .rejection-history{font-size:20px;margin:0}
 .card[data-node-detail="overview"] .counts{flex-wrap:wrap;justify-content:center;gap:2px}
 .card[data-node-detail="overview"] .counts span{padding:0 3px}
 .card[data-node-detail="overview"] .bottom{flex-wrap:wrap}
 .rejection-history{font:600 10px system-ui;color:#8e302b;background:#f8e6e1;border-left:3px solid #a34a3d;border-radius:3px;padding:3px 4px;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rejected-value{font-family:ui-monospace,monospace}
 .queue-preview{display:flex;gap:3px;margin-top:5px}.overflow{font:600 10px system-ui;margin-top:2px}
 .event-pulse{pointer-events:none;position:absolute;inset:0;border:3px solid #477eaa;border-radius:9px;animation:recorded-pulse var(--duration) ease-out both}.event-pulse.rejected{border-color:#a34a3d}@keyframes recorded-pulse{0%{opacity:0;transform:scale(.97)}30%{opacity:1}100%{opacity:0;transform:scale(1.05)}}@media(prefers-reduced-motion:reduce){.event-pulse{display:none}}
</style>
