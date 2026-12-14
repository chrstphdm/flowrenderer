import type { ReplaySession } from "./types.js";
export type * from "./types.js";
declare function require(path:string):unknown;
const runtime=require("./internal/replay.js") as {createReplay(input:unknown):ReplaySession};
export const API_VERSION="0.6.3-alpha.0";
/** Validate a JSON trace bundle and own a detached copy. The host supplies every cursor. */
export function createReplay(input:unknown):ReplaySession{return runtime.createReplay(input);}
