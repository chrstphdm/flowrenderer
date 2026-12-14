/* Copy this file to Zero Emit's repository root, build @zeroemit/sim, then run:
 * node export-zeroemit-traces.mjs [output-directory] [seed-count]
 * This executes the actual Zero Emit simulator, NOT native Nextflow.
 */
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const root=process.cwd(), output=path.resolve(process.argv[2]??'flow-traces'), seeds=Number(process.argv[3]??20);
if(!Number.isInteger(seeds)||seeds<1||seeds>1000)throw Error('seed-count must be an integer between 1 and 1000');
const {run}=await import(pathToFileURL(path.join(root,'packages/sim/dist/index.js')).href);
const ref=JSON.parse(await readFile(path.join(root,'conformance/runs.json'),'utf8'));
const pinned=(await readFile(path.join(root,'.nextflow-version'),'utf8')).trim();
assert.equal(ref.nextflow,pinned,'Nextflow reference version mismatch');
async function files(dir,rel=''){const result={};for(const e of await readdir(path.join(dir,rel),{withFileTypes:true})){const p=path.join(rel,e.name);if(e.isDirectory())Object.assign(result,await files(dir,p));else if(e.isFile())result[p.split(path.sep).join('/')]=await readFile(path.join(dir,p),'utf8');}return result;}
await mkdir(output,{recursive:true});let passed=0,failed=0;const report=[];
for(const [key,expected] of Object.entries(ref.runs)){
 if(!key.startsWith('cases/'))continue;
 const source=await files(path.join(root,'conformance',key));const code=source['main.nf'];const unordered=code.startsWith('// conformance: unordered');
 for(let seed=0;seed<seeds;seed++){
  const result=run(code,{files:source,seed});let ok=true,reason=null;
  try{assert.equal(result.error,null);assert.equal(result.status,expected.exit===0?'success':'error');assert.deepEqual(unordered?[...result.stdout].sort():result.stdout,unordered?[...expected.stdout].sort():expected.stdout);if(result.trace.truncated)throw Error('Trace truncated');}catch(e){ok=false;reason=e.message;}
  const name=key.slice(6)+'-seed-'+seed+'.json';await writeFile(path.join(output,name),JSON.stringify({code,seed,stdout:result.stdout,viewLines:result.viewLines,trace:result.trace,status:result.status,error:result.error,diagnostics:result.diagnostics,reference:{nextflow:pinned,case:key,stdout:expected.stdout,unordered,conforms:ok}},null,2));
  report.push({name,ok,reason});if(ok)passed++;else failed++;
 }
}
await writeFile(path.join(output,'_report.json'),JSON.stringify({nextflow:pinned,seeds,passed,failed,cases:report},null,2));console.log({passed,failed,output});if(failed)process.exitCode=1;
