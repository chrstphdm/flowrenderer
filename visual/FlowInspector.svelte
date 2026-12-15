<script lang="ts">
 import type {InspectionQuery,InspectionPage,ReplaySession,Token,TraceEvent} from "../dist/index.js";
 import ValueTree from "./ValueTree.svelte";
 import {describeValue} from "./values.js";
 let {lang="en",session,cursor,query,onSelect}:{lang?:"en"|"fr";session:ReplaySession;cursor:number;query:InspectionQuery|null;onSelect:(query:InspectionQuery|null)=>void}=$props();
 let fr=$derived(lang==="fr");
 const size=20;
 let offset=$state(0);
 $effect(()=>{query;offset=0;});
 let page=$derived.by(():InspectionPage|null=>{
  if(!query||session.getCursor()!==cursor)return null;
  const p=session.inspect(query,offset,size);
  if(offset>0&&offset>=p.total)return session.inspect(query,Math.max(0,Math.floor((p.total-1)/size)*size),size);
  return p;
 });
 const selectItem=(id:number)=>onSelect({kind:"history",id});
 function where(t:Token){
  if(fr)return t.place==="edge"?"Canal "+t.edge:t.place==="node"?"Opérateur "+t.node+" · entrée "+t.port:t.place==="out"?"Sortie sans abonné · opérateur "+t.node:"Écarté · "+t.reason;
  return t.place==="edge"?"Channel "+t.edge:t.place==="node"?"Operator "+t.node+" · input "+t.port:t.place==="out"?"Unsubscribed output · operator "+t.node:(t.reason==="join-unmatched"?"Unmatched":"Rejected")+" · "+t.reason;}
 function eventText(e:TraceEvent){
  if(fr)switch(e.type){
   case "emit":return "Émission · opérateur "+e.node+" · sortie "+e.output;
   case "deliver":return "Livraison · canal "+e.edge;
   case "discard":return (e.reason==="join-unmatched"?"Sans paire":"Rejet")+" · opérateur "+e.node+" · "+e.reason;
   case "view":return "view · opérateur "+e.node+" · stdout "+e.stdout;
   case "close":return "Fermeture · canal "+e.edge;
   case "println":return "println";
   case "error":return "Erreur · "+e.message;
  }
  switch(e.type){
   case "emit":return "Emit · operator "+e.node+" · output "+e.output;
   case "deliver":return "Deliver · channel "+e.edge;
   case "discard":return (e.reason==="join-unmatched"?"Unmatched":"Reject")+" · operator "+e.node+" · "+e.reason;
   case "view":return "View · operator "+e.node+" · stdout "+e.stdout;
   case "close":return "Close · channel "+e.edge;
   case "println":return "Println";
   case "error":return "Error · "+e.message;
  }
 }
</script>
<section class="inspector" {lang} aria-label={fr?"Inspecteur de trace":"Trace inspector"}>
 <header><h2>{fr?"Inspecteur de trace":"Trace inspector"}</h2>{#if query}<button type="button" onclick={()=>onSelect(null)}>{fr?"Effacer la sélection":"Clear inspection"}</button>{/if}</header>
 {#if !query}<p>{fr?"Choisissez un opérateur, un canal ou une occurrence.":"Select an operator, channel or occurrence."}</p>
 {:else if !page}<p role="status">{fr?"Inspection indisponible à cette position.":"Inspection unavailable at this displayed cursor."}</p>
 {:else}
  <p class="prefix">{fr?"Préfixe observé ·":"Observed prefix:"} {page.cursor} {fr?"événements":"events"}</p>
  {#if query.kind==="operator"||query.kind==="rejections"}
   <h3>{fr?"Opérateur":"Operator"} {query.id}</h3>
   <div class="tabs"><button type="button" aria-pressed={query.kind==="operator"} onclick={()=>onSelect({kind:"operator",id:query!.id})}>{fr?"En attente / sans abonné":"Waiting / unsubscribed"}</button><button type="button" aria-pressed={query.kind==="rejections"} onclick={()=>onSelect({kind:"rejections",id:query!.id})}>{fr?"Éléments écartés":"Discards"}</button></div>
  {:else if query.kind==="channel"}<h3>{fr?"Canal":"Channel"} {query.id} · {fr?"occurrences en attente":"pending occurrences"}</h3>
  {:else}
   <h3>{fr?"Élément":"Item"} {query.id}</h3>
   {#if page.item}
    {#key page.item.id}
     <p>{fr?"Émis par l’opérateur":"Emitted by operator"} {page.item.node}</p>
     <p class="value-text">{page.item.value.text}</p>
     <ValueTree {fr} data={page.item.value.data}/>
    {/key}
    <p>{fr?"Parents directs ·":"Direct parents:"} {page.item.parents.length}</p>
    <div class="tabs"><button type="button" aria-pressed={query.kind==="history"} onclick={()=>onSelect({kind:"history",id:query!.id})}>{fr?"Historique enregistré":"Recorded history"}</button><button type="button" aria-pressed={query.kind==="ancestors"} onclick={()=>onSelect({kind:"ancestors",id:query!.id})}>{fr?"Ancêtres":"Ancestors"}</button></div>
   {:else}<p data-inspection-unobserved>{fr?"Élément non observé à cette position.":"Item not observed at this cursor."}</p>{/if}
  {/if}
  <p data-inspection-total>{page.total} {query.kind==="history"||query.kind==="rejections"?(fr?"événements":"events"):query.kind==="ancestors"?(fr?"ancêtres":"ancestors"):"occurrences"}</p>
  <ol start={page.offset+1}>
   {#each page.rows as row,i (page.offset+i)}
    <li>
     {#if row.kind==="token"}
      <button type="button" onclick={()=>selectItem(row.token.item)}>{fr?"Inspecter l’élément":"Inspect item"} {row.token.item}</button>
      <span class="row-detail">{row.token.key} · {where(row.token)}</span><code>{describeValue(row.token.data.value.data,fr).text}</code>
     {:else if row.kind==="ancestor"}
      <button type="button" onclick={()=>selectItem(row.item.id)}>{fr?"Inspecter l’élément":"Inspect item"} {row.item.id}</button>
      <span class="row-detail">{fr?"Opérateur":"Operator"} {row.item.node} · {row.item.parents.length} {fr?"parents directs":"direct parents"}</span><code>{describeValue(row.item.value.data,fr).text}</code>
     {:else}
      <span class="row-detail">{fr?"Événement":"Event"} {row.event.step+1} · {eventText(row.event)}</span>
      {#if query.kind==="rejections"}<button type="button" onclick={()=>selectItem(row.item.id)}>{fr?"Inspecter l’élément":"Inspect item"} {row.item.id}</button><code>{describeValue(row.item.value.data,fr).text}</code>{/if}
     {/if}
    </li>
   {/each}
  </ol>
  {#if page.total>size}
   <nav aria-label={fr?"Pages de l’inspecteur":"Inspection pages"}><button type="button" disabled={page.offset===0} onclick={()=>offset=Math.max(0,page!.offset-size)}>{fr?"Page précédente":"Previous page"}</button><span>{page.offset+1}–{Math.min(page.offset+size,page.total)} / {page.total}</span><button type="button" disabled={page.offset+size>=page.total} onclick={()=>offset=page!.offset+size}>{fr?"Page suivante":"Next page"}</button></nav>
  {/if}
 {/if}
</section>
<style>
 .inspector{overflow-wrap:anywhere;font:14px system-ui;color:#263c35;background:#fff;border:1px solid #acbdb4;border-radius:8px;padding:12px;max-height:520px;overflow:auto;box-sizing:border-box}header{display:flex;justify-content:space-between;align-items:center;gap:6px}h2{font-size:16px;margin:0}h3{font-size:14px;margin:8px 0}p{margin:6px 0}.prefix,.row-detail{font-size:11px;color:#425650}.row-detail{display:block}.tabs,nav{display:flex;align-items:center;gap:5px;flex-wrap:wrap}button{font:inherit;color:inherit;background:#edf3ef;border:1px solid #81948e;border-radius:4px;padding:4px 7px;cursor:pointer}button:disabled{opacity:.55;cursor:default}button[aria-pressed=true]{background:#d7e8df;border-color:#397761}button:focus-visible{outline:2px solid #174b84;outline-offset:2px}ol{padding-left:22px;margin:6px 0}li{padding:5px 0;border-bottom:1px solid #e4e9e6}code,.value-text{font:12px ui-monospace,monospace;display:block;white-space:pre-wrap;overflow-wrap:anywhere}
</style>
