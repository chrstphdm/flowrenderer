<script lang="ts">
 import type { Token } from "../dist/index.js";
 import { describeValue,tokenLabel } from "./values.js";
 let {fr=false,token,onSelect,compact=false}:{fr?:boolean;token:Token;onSelect?:((token:Token)=>void)|undefined;compact?:boolean}=$props();
 let value=$derived(describeValue(token.data.value.data,fr));
 let label=$derived(tokenLabel(token,fr));
</script>
{#snippet content()}
 <span class="symbol" aria-hidden="true">{fr&&value.kind==="file"?"Fic.":value.symbol}</span>
 <span class="value">{value.text}</span>
{/snippet}
{#if onSelect}
 <button type="button" class="chip nodrag nopan" class:compact data-kind={value.kind} data-token-key={token.key} aria-label={label} title={label} onclick={e=>{e.stopPropagation();onSelect?.(token);}}>{@render content()}</button>
{:else}
 <span class="chip" class:compact data-kind={value.kind} data-token-key={token.key} title={label} aria-label={label}>{@render content()}</span>
{/if}
<style>
 .chip{box-sizing:border-box;display:inline-flex;align-items:center;gap:4px;max-width:100%;min-width:0;border:1px solid #6a827e;background:#f6faf8;color:#233c3a;border-radius:4px;padding:2px 4px;font:600 10px ui-monospace,monospace;text-align:left;white-space:nowrap;line-height:14px}
 button.chip{cursor:pointer}button.chip:focus-visible{outline:2px solid #174b84;outline-offset:2px}
 .symbol{font-size:9px;min-width:15px;flex-shrink:0;text-align:center;border-right:1px solid #a9b9b4;padding-right:3px}
 .value{overflow:hidden;text-overflow:ellipsis;min-width:0}
 .chip[data-kind="file"]{background:#e8f1f8;border-radius:0 6px 0 0}.chip[data-kind="map"]{background:#efe5f7;border-left:3px solid #8e73a6}
 .chip[data-kind="array"]{background:#e6f0fa;border-bottom:3px double #6a827e}.chip[data-kind="number"]{background:#fff0d0}
 .chip[data-kind="string"]{background:#e9f4e3;border-radius:8px}.chip[data-kind="boolean"]{background:#e4f3ec}
 .chip[data-kind="null"],.chip[data-kind="unknown"]{background:#ecefee;border-style:dashed}
 .compact{flex:1}
</style>
