<script lang="ts">
 import type {TraceData} from "../dist/index.js";
 import ValueTree from "./ValueTree.svelte";
 let {data,fr=false,label}:{fr?:boolean;data:TraceData;label?:string}=$props();
 const size=20;
 const typeLabel=(value:unknown)=>fr?({number:"nombre",boolean:"booléen",string:"chaîne"} as Record<string,string>)[typeof value]??typeof value:typeof value;
 let expanded=$state(false),offset=$state(0);
 let array=$derived(Array.isArray(data)?data as readonly TraceData[]:null);
 let map=$derived(data!==null&&typeof data==="object"&&"map" in data&&Array.isArray(data.map)?data.map as readonly (readonly [string|number|boolean,TraceData])[]:null);
 let path=$derived(data!==null&&typeof data==="object"&&"path" in data?data.path:null);
 let count=$derived(array?.length??map?.length??0);
 let start=$derived(Math.min(offset,Math.max(0,Math.floor((count-1)/size)*size)));
 let children=$derived(array?array.slice(start,start+size).map((value,i)=>({label:"["+String(start+i)+"]",value})):map?map.slice(start,start+size).map(([key,value])=>({label:typeLabel(key)+" "+JSON.stringify(key),value})):[]);
</script>
{#if array||map}
 <details ontoggle={e=>expanded=e.currentTarget.open}>
  <summary>{label??(fr?"Valeur":"Value")} · {array?(fr?"Tableau":"Array"):"Map"} ({count})</summary>
  {#if expanded}
   <div class="children">
    {#each children as child,i (start+i)}<ValueTree {fr} data={child.value} label={child.label}/>{/each}
    {#if count>size}<div class="paging"><button type="button" disabled={start===0} onclick={()=>offset=Math.max(0,start-size)}>{fr?"Valeurs précédentes":"Previous values"}</button><span>{start+1}–{Math.min(start+size,count)} / {count}</span><button type="button" disabled={start+size>=count} onclick={()=>offset=start+size}>{fr?"Valeurs suivantes":"Next values"}</button></div>{/if}
   </div>
  {/if}
 </details>
{:else}
 <div class="leaf"><span>{label??(fr?"Valeur":"Value")} · {path!==null?(fr?"Fichier":"File"):data===null?"Null":typeLabel(data)}</span><code>{path!==null?path:JSON.stringify(data)}</code></div>
{/if}
<style>
 details{margin:4px 0}summary{cursor:pointer;font-weight:600}.children{padding-left:12px;border-left:1px solid #aebdb6}.leaf{display:grid;gap:3px;margin:6px 0}.leaf span{font-size:11px;color:#425650}code{white-space:pre-wrap;overflow-wrap:anywhere;font:12px ui-monospace,monospace}.paging{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:11px}button{font:inherit}
</style>
