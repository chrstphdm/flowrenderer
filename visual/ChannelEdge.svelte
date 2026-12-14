<script lang="ts">
 import {BaseEdge,EdgeLabel,getSmoothStepPath,type EdgeProps} from "@xyflow/svelte";
 import type {ChannelFlowEdge} from "./xyflow-types.js";
 import TokenChip from "./TokenChip.svelte";
 let {sourceX,sourceY,targetX,targetY,sourcePosition,targetPosition,style,markerStart,markerEnd,interactionWidth,data,label}:EdgeProps<ChannelFlowEdge>=$props();
 let [path,x,y]=$derived(getSmoothStepPath({sourceX,sourceY,targetX,targetY,sourcePosition,targetPosition}));
</script>
<BaseEdge {path} {style} {markerStart} {markerEnd} {interactionWidth}/>
<EdgeLabel {x} {y}>
 <div class="channel-preview" data-channel-id={data?.id}>
  <span class="status">{label}</span>
  {#if data}
   {#each data.preview as token (token.key)}<TokenChip {token} onSelect={data.onTokenSelect}/>{/each}
   {#if data.pending>data.preview.length}<span class="overflow">+{data.pending-data.preview.length} more</span>{/if}
  {/if}
 </div>
</EdgeLabel>
<style>
 .channel-preview{display:grid;gap:3px;width:max-content;max-width:104px;min-width:54px;padding:3px;border-radius:5px;background:#f3f6f3eb;border:1px solid #acbdb4;color:#233c3a;font:11px system-ui;text-align:center}
 .status{font-weight:600;white-space:nowrap}.overflow{font:600 10px system-ui}
</style>
