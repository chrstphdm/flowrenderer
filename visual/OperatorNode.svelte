<script lang="ts">
  import { Handle, Position, type NodeProps } from "@xyflow/svelte";
  import type { OperatorFlowNode } from "./xyflow-types.js";
  import { portId } from "./layout.js";
  import TokenChip from "./TokenChip.svelte";
  import { operatorIcon } from "./icons.js";
  let {data}:NodeProps<OperatorFlowNode>=$props();
  let p=$derived(data.placement);
  let icon=$derived(operatorIcon(data.kind));
  const top=(i:number,n:number)=>p.height/2+(i-(n-1)/2)*24;
</script>
<div class="card" class:active={data.active} style:height={p.height+"px"} style:width={p.width+"px"}>
  {#each p.inputs as port,i (port)}
    <Handle type="target" position={Position.Left} id={portId(p.id,"in",port)} style={"top:"+top(i,p.inputs.length)+"px"} isConnectable={false}/>
  {/each}
  {#each p.outputs as port,i (port)}
    <Handle type="source" position={Position.Right} id={portId(p.id,"out",port)} style={"top:"+top(i,p.outputs.length)+"px"} isConnectable={false}/>
  {/each}
  <div class="head"><svg viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges">{@html icon}</svg><div class="name"><strong>{data.kind}</strong><small>Line {data.line}{data.active?" · current event":""}</small></div></div>
  <div class="counts"><span title="Received">IN {data.received}</span><span title="Emitted">OUT {data.emitted}</span><span class:reject={data.discarded>0} title="Discarded">REJ {data.discarded}</span></div>
  <div class="bottom"><span>Waiting {data.waiting}</span><span>Unsub. {data.terminal}</span></div>
  {#if data.preview.length}<div class="queue-preview">{#each data.preview as token (token.key)}<TokenChip {token} onSelect={data.onTokenSelect} compact/>{/each}</div>{/if}
  {#if data.waiting>data.preview.length}<div class="overflow">+{data.waiting-data.preview.length} more waiting</div>{/if}
</div>
<style>
  .card{box-sizing:border-box;background:#fff;color:#243942;border:1px solid #81948e;border-radius:9px;padding:8px 10px;overflow:visible;font:12px system-ui,sans-serif;box-shadow:0 2px 6px #263e3718}
  .card.active{outline:2px solid #397761;outline-offset:2px}
  .head{display:flex;align-items:center;gap:8px;min-width:0}.head svg{width:32px;height:32px;flex-shrink:0}.name{display:grid;min-width:0}.name strong{font:600 14px ui-monospace,monospace;overflow:hidden;text-overflow:ellipsis}.name small{font-size:10px;color:#51645e}
  .counts,.bottom{display:flex;justify-content:space-between;gap:4px;margin-top:6px;white-space:nowrap;font-variant-numeric:tabular-nums}.counts span{background:#edf1ef;border-radius:3px;padding:2px 4px}.counts .reject{color:#8e302b;background:#f8e6e1}.bottom,.preview{font-size:10px;color:#425650}.preview{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:3px}
.queue-preview{display:flex;gap:3px;margin-top:5px}.overflow{font:600 10px system-ui;margin-top:2px}
</style>
