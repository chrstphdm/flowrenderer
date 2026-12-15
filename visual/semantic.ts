import type { TraceData } from "../dist/index.js";
import { kindMeta,type ValueKind } from "./values.js";

export type DetailLevel="overview"|"grouped"|"detail";
export type DetailMode="auto"|DetailLevel;
export const GROUP_LIMIT=3;
export interface ValueGroup {readonly kind:ValueKind;readonly count:number;readonly label:string;readonly symbol:string}
export type KindCounts=Map<ValueKind,number>;

/** Hysteresis keeps the visible representation stable near each boundary. */
export function detailForZoom(zoom:number,previous:DetailLevel|null=null):DetailLevel{
 if(!Number.isFinite(zoom)||zoom<=0)return previous??"detail";
 if(previous==="overview")return zoom>=.9?"detail":zoom>=.65?"grouped":"overview";
 if(previous==="grouped")return zoom<.55?"overview":zoom>=.9?"detail":"grouped";
 if(previous==="detail")return zoom<.55?"overview":zoom<.8?"grouped":"detail";
 return zoom<.58?"overview":zoom<.85?"grouped":"detail";
}
export function observedKind(data:TraceData):ValueKind{
 if(data===null)return "null";
 if(Array.isArray(data))return "array";
 if(typeof data==="object"){
  if("path" in data&&typeof data.path==="string")return "file";
  if("map" in data&&Array.isArray(data.map))return "map";
  return "unknown";
 }
 if(typeof data==="string")return "string";
 if(typeof data==="number")return "number";
 if(typeof data==="boolean")return "boolean";
 return "unknown";
}
export function addOccurrence(counts:KindCounts,data:TraceData):void{
 const kind=observedKind(data);counts.set(kind,(counts.get(kind)??0)+1);
}
export function valueGroups(counts:ReadonlyMap<ValueKind,number>):readonly ValueGroup[]{
 return [...counts].sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:a[0]>b[0]?1:0)).map(([kind,count])=>({kind,count,label:kindMeta[kind][0],symbol:kindMeta[kind][1]}));
}
export function groupPreview(groups:readonly ValueGroup[],limit=GROUP_LIMIT){
 if(!Number.isSafeInteger(limit)||limit<0||limit>8)throw RangeError("Group limit must be 0..8");
 return {visible:groups.slice(0,limit),hiddenKinds:Math.max(0,groups.length-limit),hiddenCount:groups.slice(limit).reduce((sum,g)=>sum+g.count,0)};
}
