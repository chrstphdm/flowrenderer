<script lang="ts">
 import {groupPreview,GROUP_LIMIT,type ValueGroup} from "./semantic.js";
 import {kindLabel} from "./values.js";
 let {fr=false,groups,limit=GROUP_LIMIT,compact=false}:{fr?:boolean;groups:readonly ValueGroup[];limit?:number;compact?:boolean}=$props();
 let preview=$derived(groupPreview(groups,limit));
</script>
{#if groups.length}
 <div class="groups" class:compact aria-label={fr?"Occurrences par type observé":"Occurrence counts by recorded value type"}>
  <div class="chips">
   {#each preview.visible as g (g.kind)}
    <span class="group" data-group-kind={g.kind} data-group-count={g.count} aria-label={kindLabel(g.kind,fr)+": "+g.count+" occurrences"} title={kindLabel(g.kind,fr)+": "+g.count+" occurrences"}><span class="symbol" aria-hidden="true">{fr&&g.kind==="file"?"Fichier":g.symbol}</span><b>×{g.count}</b></span>
   {/each}
  </div>
  {#if preview.hiddenKinds}<span class="overflow" data-group-overflow={preview.hiddenCount}>+{preview.hiddenCount} {fr?"sur":"in"} {preview.hiddenKinds} types</span>{/if}
 </div>
{/if}
<style>
 .groups{display:grid;gap:3px;min-width:0}.chips{display:flex;flex-wrap:wrap;gap:3px;justify-content:center}.group{display:inline-flex;align-items:center;gap:3px;border:1px solid #81948e;border-radius:4px;padding:2px 3px;color:#263c35;background:#edf3ef;font:600 10px ui-monospace,monospace;white-space:nowrap;line-height:13px}.symbol{font-size:9px;border-right:1px solid #a9b9b4;padding-right:3px}.group[data-group-kind="file"]{background:#e8f1f8;border-radius:0 6px 0 0}.group[data-group-kind="array"]{background:#e6f0fa;border-bottom:3px double #6a827e}.group[data-group-kind="map"]{background:#efe5f7;border-left:3px solid #8e73a6}.group[data-group-kind="number"]{background:#fff0d0}.group[data-group-kind="string"]{background:#e9f4e3;border-radius:8px}.group[data-group-kind="null"],.group[data-group-kind="unknown"]{border-style:dashed}.overflow{font:600 10px system-ui;white-space:nowrap}.compact .chips{justify-content:flex-start}.compact{margin-top:5px}
 .group:only-child,.group:only-child .symbol{font-size:14px;line-height:16px}
</style>
