const {mkdtempSync,writeFileSync,rmSync}=require("node:fs");
const {tmpdir}=require("node:os");
const {join,resolve}=require("node:path");
const {execFileSync}=require("node:child_process");
const assert=require("node:assert/strict");
const root=resolve(__dirname,".."),tmp=mkdtempSync(join(tmpdir(),"flowrenderer-consumer-"));
const npm=process.platform==="win32"?"npm.cmd":"npm";
function run(cmd,args,cwd){return execFileSync(cmd,args,{cwd,encoding:"utf8",stdio:["ignore","pipe","inherit"]});}
try{
 const packed=JSON.parse(run(npm,["pack","--ignore-scripts","--json","--pack-destination",tmp],root))[0];
 assert.ok(packed.files.every(f=>!f.path.startsWith("prototype/")&&!f.path.startsWith("tests/")));
 assert.ok(packed.files.some(f=>f.path==="dist/index.d.ts"));
 writeFileSync(join(tmp,"package.json"),JSON.stringify({name:"consumer",private:true,type:"module"}));
 run(npm,["install","--ignore-scripts","--no-audit","--no-fund",join(tmp,packed.filename)],tmp);
 const program='import { createReplay, API_VERSION, type TraceBundle, type ReplaySnapshot } from "flowrenderer";\n'+
 'const bundle: TraceBundle = { trace: { schemaVersion: 2, graph: { nodes: [], edges: [] }, truncated: false, events: [{ step: 0, type: "println", stdout: 0, count: 1 }] }, stdout: ["hello"] };\n'+
 'const replay = createReplay(bundle); const result: ReplaySnapshot = replay.seek(1);\n'+
 'if(result.console.rows[0]?.text !== "hello" || result.frame.tokens.length || API_VERSION !== '+JSON.stringify(require("../package.json").version)+') throw Error("consumer failed");\n'+
 'if("FlowCore" in globalThis || "FlowReplay" in globalThis) throw Error("global pollution");\n';
 writeFileSync(join(tmp,"empty-types.d.ts"),"export {};\n");
 for(const ext of ["mts","cts"])writeFileSync(join(tmp,"consumer."+ext),program);
 run(process.execPath,[require.resolve("typescript/bin/tsc"),"--strict","--noUncheckedIndexedAccess","--exactOptionalPropertyTypes","--target","ES2022","--module","Node16","--types", "./empty-types.d.ts","consumer.mts","consumer.cts"],tmp);
 for(const ext of ["mjs","cjs"])run(process.execPath,[join(tmp,"consumer."+ext)],tmp);
 console.log("Installed tarball, strict TS ESM + CJS consumer OK; "+packed.size+" compressed bytes");
}finally{rmSync(tmp,{recursive:true,force:true});}
