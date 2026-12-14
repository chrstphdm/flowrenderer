<script lang="ts">
 import {untrack} from "svelte";
 import {useViewport} from "@xyflow/svelte";
 let {onZoom}:{onZoom:(zoom:number)=>void}=$props();
 const viewport=useViewport();
 $effect(()=>{const zoom=viewport.current.zoom;untrack(()=>onZoom(zoom));});
</script>
