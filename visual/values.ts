import type { TraceData, Token } from "../dist/index.js";
export const PREVIEW_LIMIT=3;
export type ValueKind="file"|"map"|"array"|"string"|"number"|"boolean"|"null"|"unknown";
export interface ValuePreview {readonly kind:ValueKind;readonly label:string;readonly symbol:string;readonly text:string}
const clip=(text:string,n=18)=>Array.from(text).length>n?Array.from(text).slice(0,n-1).join("")+"…":text;
export const kindMeta:Record<ValueKind,readonly [string,string]>={file:["File","FILE"],map:["Map","MAP"],array:["Array (list or tuple not distinguished)","[ ]"],string:["String","Aa"],number:["Number","#"],boolean:["Boolean","T/F"],null:["Null","∅"],unknown:["Unknown","?"]};
/** TraceData has no tuple tag. Never infer one from shape or contents. */
export function describeValue(data:TraceData):ValuePreview{
  let kind:ValueKind="unknown",text="?";
  if(data===null){kind="null";text="null";}
  else if(Array.isArray(data)){
    kind="array";text=data.length+" items";
    const first=data[0];
    // Preview a recorded position, not an inferred key or a tuple type.
    if(first!==undefined&&(first===null||typeof first==="string"||typeof first==="number"||typeof first==="boolean"))text="[0] "+clip(JSON.stringify(first),8)+" · "+data.length;
  }
  else if(typeof data==="object"){
    if("path" in data&&typeof data.path==="string"){kind="file";text=data.path.split(/[\\/]/).at(-1)||data.path;}
    else if("map" in data&&Array.isArray(data.map)){kind="map";text=data.map.length+" keys";}
  }else if(typeof data==="string"){kind="string";text=JSON.stringify(data);}
  else if(typeof data==="number"){kind="number";text=String(data);}
  else if(typeof data==="boolean"){kind="boolean";text=String(data);}
  return {kind,label:kindMeta[kind][0],symbol:kindMeta[kind][1],text:clip(text)};
}
export function tokenLabel(token:Token):string{
  const v=describeValue(token.data.value.data);
  const where=token.place==="edge"?"channel "+token.edge:token.place==="node"?"operator "+token.node+", input "+token.port:token.place+" at operator "+token.node;
  return v.label+" · item "+token.item+" · "+where+" · "+token.data.value.text;
}
