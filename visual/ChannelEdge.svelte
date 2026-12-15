<script lang="ts">
 import {BaseEdge,EdgeLabel,getSmoothStepPath,type EdgeProps} from "@xyflow/svelte";
 import type {ChannelFlowEdge} from "./xyflow-types.js";
 import TokenChip from "./TokenChip.svelte";
 import GroupPreview from "./GroupPreview.svelte";
 import { forkPath } from "./fork-routing.js";
 import { describeValue } from "./values.js";
 let {sourceX,sourceY,targetX,targetY,sourcePosition,targetPosition,style,markerStart,markerEnd,interactionWidth,data,label}:EdgeProps<ChannelFlowEdge>=$props();
 let [path,x,y]=$derived(data?.route?forkPath({sourceX,sourceY,targetX,targetY},data.route):getSmoothStepPath({sourceX,sourceY,targetX,targetY,sourcePosition,targetPosition}));
</script>
<BaseEdge {path} {style} {markerStart} {markerEnd} {interactionWidth}/>
{#if data?.motion && data.motionDuration}
 {#key data.motionStep}
  {@const cue=data.motion}
  <g class="motion-ghost" class:coarse={data.detail!=="detail"} aria-hidden="true" pointer-events="none" data-motion-direction={cue.direction} data-motion-item={cue.item.id} opacity="0">
   <rect x="-31" y="-10" width="62" height="20" rx="4" fill="#fff0d0" stroke="#477eaa" stroke-width="1.5"/>
   <text y="3" text-anchor="middle" fill="#263c35" font-size="9" font-family="monospace">{describeValue(cue.item.value.data,data.fr).symbol} {Array.from(describeValue(cue.item.value.data,data.fr).text).slice(0,8).join("")}</text>
   <animateMotion {path} dur={data.motionDuration+"ms"} keyPoints={cue.direction==="emit"?"0;0.5":"0.5;1"} keyTimes="0;1" calcMode="linear" fill="freeze"/>
   <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.12;0.8;1" dur={data.motionDuration+"ms"} fill="freeze"/>
  </g>
 {/key}
{/if}
<EdgeLabel {x} {y}>
 <div class="channel-preview" data-channel-id={data?.id} data-channel-detail={data?.detail} data-fork-lane={data?.forkLane?.index} data-fork-count={data?.forkLane?.count}>
  <span class="channel-name" title={data?.name??((data?.fr?"Canal ":"Channel ")+data?.id)}>{data?.name??((data?.fr?"Canal ":"Channel ")+data?.id)}</span>
  {#if data?.forkLane}<span class="copy">{data.fr?"copie":"copy"} {data.forkLane.index+1}/{data.forkLane.count}</span>{/if}
  <span class="status">{label}</span>
  {#if data?.detail==="detail"}
   {#each data.preview as token (token.key)}<TokenChip fr={data.fr} {token} onSelect={data.onTokenSelect}/>{/each}
   {#if data.pending>data.preview.length}<span class="overflow">+{data.pending-data.preview.length} {data.fr?"autres":"more"}</span>{/if}
  {:else if data?.detail==="grouped"}<GroupPreview fr={data.fr} groups={data.groups}/>
  {/if}
 </div>
</EdgeLabel>
<style>
 .channel-preview{display:grid;gap:2px;box-sizing:border-box;width:max-content;max-width:132px;grid-template-columns:minmax(0,1fr);min-width:54px;padding:3px;border-radius:5px;background:#f3f6f3eb;border:1px solid #acbdb4;color:#233c3a;font:11px system-ui;text-align:center}
 .channel-name{font:600 11px ui-monospace,monospace;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}.status{font-weight:600;white-space:nowrap}.overflow{font:600 10px system-ui}
 .channel-preview[data-channel-detail="grouped"],.channel-preview[data-channel-detail="grouped"] .channel-name{font-size:16px}
 .motion-ghost.coarse{visibility:hidden}.channel-preview[data-channel-detail="overview"]{font-size:20px;padding:4px;max-width:142px}.channel-preview[data-channel-detail="overview"] .channel-name{font-size:20px}.copy{font-weight:600;color:#285d77}
 @media(prefers-reduced-motion:reduce){.motion-ghost{display:none}}
</style>
