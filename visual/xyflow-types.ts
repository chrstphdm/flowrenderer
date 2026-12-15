import type { Node, Edge } from "@xyflow/svelte";
import type { NodePresentation, EdgePresentation } from "./model.js";
import type { EdgeMotion, StepMotion } from "./motion.js";
import type { ForkLane } from "./fork-routing.js";
import type { DetailLevel } from "./semantic.js";
export type OperatorFlowNode=Node<NodePresentation & {fr:boolean;detail:DetailLevel;onTokenSelect?:TokenSelect|undefined;motion?:StepMotion|undefined} & Record<string,unknown>,"operator">;

import type { Token } from "../dist/index.js";
export type TokenSelect=(token:Token)=>void;
export type ChannelFlowEdge=Edge<EdgePresentation & {fr:boolean;detail:DetailLevel;onTokenSelect?:TokenSelect|undefined;motion?:EdgeMotion|undefined;motionStep?:number|undefined;motionDuration?:number|undefined;route?:ForkLane|undefined;forkLane?:ForkLane|undefined} & Record<string,unknown>,"channel">;
