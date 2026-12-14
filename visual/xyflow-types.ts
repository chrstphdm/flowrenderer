import type { Node } from "@xyflow/svelte";
import type { NodePresentation } from "./model.js";
export type OperatorFlowNode=Node<NodePresentation & Record<string,unknown>,"operator">;
