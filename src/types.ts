/** Structural presentation contract for recorded Nextflow traces, not an execution API. */
export type TraceData = null | boolean | number | string | readonly TraceData[] |
  { readonly map: readonly (readonly [string | number | boolean, TraceData])[] } |
  { readonly path: string };
export interface TraceValue { readonly text:string; readonly data:TraceData }
export interface TraceNode { readonly id:number; readonly kind:string; readonly line:number; readonly column:number }
export interface TraceEdge { readonly id:number; readonly from:number; readonly to:number; readonly port:number; readonly output:number; readonly name:string|null }
export interface TraceGraph { readonly nodes:readonly TraceNode[]; readonly edges:readonly TraceEdge[] }
interface EventBase { readonly step:number }
export interface EmitEvent extends EventBase { readonly type:"emit"; readonly node:number; readonly output:number; readonly item:number; readonly parents:readonly number[]; readonly value:TraceValue }
export interface DeliverEvent extends EventBase { readonly type:"deliver"; readonly edge:number; readonly item:number }
export interface DiscardEvent extends EventBase { readonly type:"discard"; readonly node:number; readonly item:number; readonly reason:string }
export interface CloseEvent extends EventBase { readonly type:"close"; readonly edge:number }
export interface ErrorEvent extends EventBase { readonly type:"error"; readonly line:number; readonly column:number; readonly message:string }
export interface LegacyViewEvent extends EventBase { readonly type:"view"; readonly node:number; readonly item:number; readonly index:number; readonly stdout:number; readonly count?:never }
export interface ViewEvent extends EventBase { readonly type:"view"; readonly node:number; readonly item:number; readonly index:number; readonly stdout:number; readonly count:number }
export interface PrintlnEvent extends EventBase { readonly type:"println"; readonly stdout:number; readonly count:number }
type SharedEvent=EmitEvent|DeliverEvent|DiscardEvent|CloseEvent|ErrorEvent;
export type TraceEvent=SharedEvent|LegacyViewEvent|ViewEvent|PrintlnEvent;
export type Trace = {readonly graph:TraceGraph;readonly truncated:boolean} & (
 {readonly schemaVersion?:1;readonly events:readonly (SharedEvent|LegacyViewEvent)[]} |
 {readonly schemaVersion:2;readonly events:readonly (SharedEvent|ViewEvent|PrintlnEvent)[]}
);
export interface TraceBundle { readonly trace:Trace; readonly stdout?:readonly string[]; readonly viewLines?:readonly string[] }
export type DetailMode="detail"|"compact"|"overview";
export interface Item { readonly id:number; readonly node:number; readonly value:TraceValue; readonly parents:readonly number[] }
export type Token = {readonly key:string;readonly item:number;readonly data:Item} & (
 {readonly place:"edge";readonly edge:number} |
 {readonly place:"node";readonly node:number;readonly port:number} |
 {readonly place:"bin";readonly node:number;readonly reason:string} |
 {readonly place:"out";readonly node:number}
);
export interface NodeCounts { readonly received:number; readonly emitted:number; readonly discarded:number; readonly views:number }
export interface Frame {
 readonly cursor:number;readonly schemaVersion:1|2;readonly totalEvents:number;readonly truncated:boolean;
 readonly stdoutEvents:readonly (LegacyViewEvent|ViewEvent|PrintlnEvent)[];
 readonly counts:Readonly<Partial<Record<number,NodeCounts>>>;
 readonly items:ReadonlyMap<number,Item>;readonly tokens:readonly Token[];
 readonly closed:ReadonlySet<number>;readonly views:readonly (LegacyViewEvent|ViewEvent)[];
 readonly rejections:readonly DiscardEvent[];readonly error:ErrorEvent|null;readonly event:TraceEvent|null;readonly complete:boolean;
}
export interface LayoutNode extends TraceNode { readonly x:number; readonly y:number; readonly inputs:readonly number[];readonly outputs:readonly number[] }
type Point=readonly [number,number];
export interface LayoutEdge extends TraceEdge { readonly p:readonly [Point,Point,Point,Point] }
export interface GraphLayout { readonly width:number;readonly height:number;readonly nodes:readonly LayoutNode[];readonly edges:readonly LayoutEdge[] }
export type PositionedToken=(Token&{readonly x:number;readonly y:number})|{
 readonly key:string;readonly group:readonly Token[];readonly count:number;readonly x:number;readonly y:number;
 readonly place:Token["place"];readonly edge?:number|undefined;readonly node?:number|undefined;readonly port?:number|undefined;
};
export interface Parent { readonly id:number; readonly data:Item|null;readonly local:readonly {readonly key:string;readonly port:number}[];readonly retained:boolean;readonly archived:boolean }
export interface Transition {
 readonly kind:"merge"|"derive"|"source"|TraceEvent["type"];
 readonly event:TraceEvent; readonly output:Item|null; readonly parents:readonly Parent[];readonly item:Item|null;
}
export interface ConsoleRow {readonly step:number;readonly stdout:number;readonly index?:number;readonly type?:"view"|"println";readonly count?:number;readonly text:string|null}
export interface ConsoleProjection {readonly version:1|2;readonly rows:readonly ConsoleRow[];readonly pending:boolean;readonly partial:boolean;readonly recordedLines:number|null}
export interface ReplaySnapshot {readonly frame:Frame;readonly previousFrame:Frame|null;readonly transition:Transition|null;readonly console:ConsoleProjection}
export interface ReplayInfo {readonly version:1|2;readonly eventCount:number;readonly truncated:boolean}
export interface Queue {readonly node:number;readonly port:number;readonly items:readonly Token[];readonly count:number;readonly closed:boolean}
export interface EdgeStats {readonly pending:number;readonly closed:boolean}
export interface Dependencies {readonly nodes:ReadonlyMap<number,"selected"|"upstream"|"downstream">;readonly edges:ReadonlyMap<number,"upstream"|"downstream">}
export type InspectionQuery={readonly kind:"channel"|"operator"|"rejections"|"history"|"ancestors";readonly id:number};
export type InspectionRow={readonly kind:"token";readonly token:Token}|{readonly kind:"event";readonly event:EmitEvent|DeliverEvent|DiscardEvent|LegacyViewEvent|ViewEvent;readonly item:Item}|{readonly kind:"ancestor";readonly item:Item};
export interface InspectionPage {
 readonly cursor:number;readonly query:InspectionQuery;readonly total:number;readonly offset:number;readonly limit:number;
 readonly item:Item|null;readonly rows:readonly InspectionRow[];
}
export interface ReplaySession {
 /** Current observed prefix only. Does not advance or rewind the session. */
 inspect(query:InspectionQuery,offset?:number,limit?:number):InspectionPage;
 getInfo():ReplayInfo;
 getCursor():number;
 getLayout():GraphLayout;
 getSnapshot():ReplaySnapshot;
 /** Absolute number of observed events, 0..eventCount. Throws on an invalid cursor. */
 seek(cursor:number):ReplaySnapshot;
 getPositions(mode?:DetailMode):readonly PositionedToken[];
 getQueues():readonly Queue[];
 getDependencies(node:number):Dependencies;
 getLineage(item:number):ReadonlySet<number>;
 getEdgeStats():ReadonlyMap<number,EdgeStats>;
}
