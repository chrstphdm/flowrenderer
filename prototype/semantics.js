/* Presentation only: never infer a console message from a value. */
(function(root){'use strict';
const reasons={filter:'Condition non satisfaite', 'map-null':'Résultat null : aucune émission', 'join-unmatched':'Aucun partenaire à la fermeture', 'split-empty':'Aucune ligne produite', 'branch-none':'Aucune condition satisfaite'};
function consoleRows(frame,scenario){return frame.views.map(e=>({step:e.step,stdout:e.stdout,index:e.index,text:typeof scenario.viewLines?.[e.index]==='string'?scenario.viewLines[e.index]:typeof scenario.stdout?.[e.stdout]==='string'?scenario.stdout[e.stdout]:null}));}
function rejectionLabel(reason){return reasons[reason]??String(reason??'Motif non fourni');}
root.FlowSemantics={consoleRows,rejectionLabel};if(typeof module!=='undefined')module.exports=root.FlowSemantics;
})(globalThis);
