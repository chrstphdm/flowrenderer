/* Presentation only: never infer a console message from a value. */
(function(root){'use strict';
const C=typeof module!=='undefined'?require('./core'):root.FlowCore;
const reasons={filter:'Condition non satisfaite', 'map-null':'Résultat null : aucune émission', 'join-unmatched':'Aucun partenaire à la fermeture', 'split-empty':'Aucune ligne produite', 'branch-none':'Aucune condition satisfaite'};
function suppliedLines(value,name){
 if(value!==undefined&&(!Array.isArray(value)||Array.from(value).some(v=>typeof v!=='string')))throw Error(name+' doit être un tableau de chaînes');
}
function validateBundle(scenario){
 const trace=C.validate(scenario.trace),version=C.versionOf(trace);
 suppliedLines(scenario.stdout,'stdout');suppliedLines(scenario.viewLines,'viewLines');
 if(version===2){
  let count=0,views=0;
  for(const e of trace.events){
   if(e.type!=='view'&&e.type!=='println')continue;
   count=e.stdout+e.count;
   if(scenario.stdout!==undefined&&count>scenario.stdout.length)throw Error('Plage stdout hors des sorties fournies au pas '+e.step);
   if(e.type==='view'){
    views++;
    if(scenario.viewLines!==undefined){
     const text=scenario.viewLines[e.index];
     if(typeof text!=='string'||text.split('\n').length!==e.count)throw Error('Sortie view incompatible au pas '+e.step);
     if(scenario.stdout!==undefined&&scenario.stdout.slice(e.stdout,count).join('\n')!==text)throw Error('Désaccord stdout/viewLines au pas '+e.step);
    }
   }
  }
  if(!trace.truncated&&((scenario.stdout!==undefined&&count!==scenario.stdout.length)||(scenario.viewLines!==undefined&&views!==scenario.viewLines.length)))throw Error('Sorties non couvertes par la trace v2');
 }
 return scenario;
}
function consoleRows(frame,scenario){
 if(frame.schemaVersion!==2)return frame.views.map(e=>({step:e.step,stdout:e.stdout,index:e.index,text:typeof scenario.viewLines?.[e.index]==='string'?scenario.viewLines[e.index]:typeof scenario.stdout?.[e.stdout]==='string'?scenario.stdout[e.stdout]:null}));
 return frame.stdoutEvents.map(e=>{
  const lines=Array.isArray(scenario.stdout)?scenario.stdout.slice(e.stdout,e.stdout+e.count):null;
  const text=lines?.length===e.count&&lines.every(v=>typeof v==='string')?lines.join('\n'):
    e.type==='view'&&typeof scenario.viewLines?.[e.index]==='string'&&scenario.viewLines[e.index].split('\n').length===e.count?scenario.viewLines[e.index]:null;
  return {step:e.step,type:e.type,stdout:e.stdout,count:e.count,...(e.type==='view'?{index:e.index}:{}),text};
 });
}
function consoleProjection(frame,scenario){
 const rows=consoleRows(frame,scenario),version=frame.schemaVersion??1;
 return {version,rows,pending:frame.cursor<frame.totalEvents,
  partial:version===1||frame.truncated===true||scenario.stdout===undefined||rows.some(r=>r.text===null),
  recordedLines:version===2?rows.reduce((sum,r)=>sum+r.count,0):null};
}
function rejectionLabel(reason){return reasons[reason]??String(reason??'Motif non fourni');}
const api={validateBundle,consoleRows,consoleProjection,rejectionLabel};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FlowSemantics=api;
})(globalThis);
