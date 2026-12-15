<script lang="ts">
 import {untrack} from "svelte";
 import {useViewport,useSvelteFlow} from "@xyflow/svelte";
 import type {Placement} from "./layout.js";
 let {width,height,placements,onZoom}:{width:number;height:number;placements:readonly Placement[];onZoom:(zoom:number)=>void}=$props();
 const viewport=useViewport();
 const {fitBounds}=useSvelteFlow();
 // Use all ELK extents, including nodes not yet measured by Svelte Flow.
 $effect(()=>{
   if(!width||!height||!placements.length)return;
   const x=Math.min(...placements.map(p=>p.x)),y=Math.min(...placements.map(p=>p.y));
   const right=Math.max(...placements.map(p=>p.x+p.width)),bottom=Math.max(...placements.map(p=>p.y+p.height));
   const frame=requestAnimationFrame(()=>void fitBounds({x,y,width:right-x,height:bottom-y},{duration:0,padding:0.1}));
   return ()=>cancelAnimationFrame(frame);
 });
 $effect(()=>{const zoom=viewport.current.zoom;untrack(()=>onZoom(zoom));});
</script>
