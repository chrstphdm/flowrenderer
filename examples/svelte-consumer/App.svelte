<script lang="ts">
 import {createReplay,type TraceBundle,type InspectionQuery} from "flowrenderer";
 import FlowGraph from "flowrenderer/svelte";
 import FlowInspector from "flowrenderer/inspector";
 import fixture from "./fixture.json";
 const bundle=fixture as TraceBundle;
 let lang=$state<"en"|"fr">("en");
 let input=$state.raw(bundle);
 const initialReplay=createReplay(bundle);
 let replay=$state.raw(initialReplay);
 let snapshot=$state.raw(initialReplay.getSnapshot());
 let selected=$state("");
 let inspection=$state.raw<InspectionQuery|null>(null);
 let error=$state("");
 let animateStep=$state(false);
 let motionDurationMs=$state(320);
 let detailMode=$state<"auto"|"overview"|"grouped"|"detail">("auto");
 function seek(cursor:number,animate=false){selected="";animateStep=animate;snapshot=replay.seek(cursor);}
 async function load(event:Event){
   const file=(event.currentTarget as HTMLInputElement).files?.[0];if(!file)return;
   try{const b=JSON.parse(await file.text());const r=createReplay(b);animateStep=false;input=b;replay=r;snapshot=r.getSnapshot();selected="";inspection=null;error="";}catch(e){error=String(e);}
 }
</script>
<main>
 <h1>FlowRenderer · Nextflow lab</h1>
 <p>Host-controlled graph · synthetic sample or imported trace bundle · no execution.</p>
 <div class="toolbar">
  <button onclick={()=>seek(0)}>Reset</button><button onclick={()=>seek(snapshot.frame.cursor-1)} disabled={snapshot.frame.cursor===0}>Previous</button>
  <button onclick={()=>seek(snapshot.frame.cursor+1,true)} disabled={snapshot.frame.cursor===replay.getInfo().eventCount}>Next</button>
  <label>Event <input type="range" min="0" max={replay.getInfo().eventCount} value={snapshot.frame.cursor} oninput={e=>seek(Number(e.currentTarget.value))}/></label>
  <label>Motion <select bind:value={motionDurationMs}><option value={320}>Normal</option><option value={0}>Off</option></select></label>
  <label>Detail <select aria-label="Detail" bind:value={detailMode}><option value="auto">Auto</option><option value="overview">Overview</option><option value="grouped">Grouped</option><option value="detail">Occurrences</option></select></label>
  <output data-testid="cursor">{snapshot.frame.cursor}/{replay.getInfo().eventCount}</output>
  <label>Language <select bind:value={lang}><option value="en">English</option><option value="fr">Français</option></select></label>
  <label>Import <input type="file" accept=".json,application/json" onchange={load}/></label>
 </div>
 {#if error}<p role="alert">{error}</p>{/if}
 <div class="graph"><FlowGraph {lang} graph={input.trace.graph} {snapshot} {animateStep} {motionDurationMs} {detailMode} onNodeSelect={id=>{selected="Operator "+id;inspection={kind:"operator",id};}} onEdgeSelect={id=>{selected="Channel "+id;inspection={kind:"channel",id};}} onTokenSelect={token=>{selected="Item "+token.item+" · "+token.key+" · "+token.data.value.text;inspection={kind:"history",id:token.item};}}/></div>
 <p data-testid="selection">{selected||"Select an operator or channel."}</p>
 <FlowInspector {lang} session={replay} cursor={snapshot.frame.cursor} query={inspection} onSelect={q=>inspection=q}/>
 <section><h2>Recorded console</h2><p>{snapshot.console.partial?"Partial chronology":"Trace v2 · observed prefix"}</p><pre data-testid="console">{snapshot.console.rows.map(r=>r.text??"[Output unavailable]").join("\n")}</pre></section>
</main>
<style>
 main{font:15px system-ui;max-width:1180px;margin:20px auto;color:#263c35;padding:0 16px}.toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:15px 0}.graph{display:grid;grid-template-rows:470px auto;border:1px solid #b5c3bb;margin-bottom:12px}button,input{font:inherit}button{padding:6px 12px}pre{background:#243d42;color:#edf5ed;padding:12px;min-height:60px;white-space:pre-wrap}h1{font-size:24px}h2{font-size:18px}
</style>