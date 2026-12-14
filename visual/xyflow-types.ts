import type { Node, Edge } from "@xyflow/svelte";
import type { NodePresentation, EdgePresentation } from "./model.js";
export type OperatorFlowNode=Node<NodePresentation & {onTokenSelect?:TokenSelect|undefined} & Record<string,unknown>,"operator">;

import type { Token } from "../dist/index.js";
export type TokenSelect=(token:Token)=>void;
export type ChannelFlowEdge=Edge<EdgePresentation & {onTokenSelect?:TokenSelect|undefined} & Record<string,unknown>,"channel">;
