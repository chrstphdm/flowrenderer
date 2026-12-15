/* Synthetic example, explicitly not a native Nextflow execution. */
(function(root){'use strict';
const code="workflow {\n  println 'start'\n  channel.of(7).view { n -> \"value: ${n}\\nobserved\" }\n}";
const trace={schemaVersion:2,graph:{nodes:[{id:1,kind:'of',line:3,column:11},{id:2,kind:'view',line:3,column:17}],edges:[{id:1,from:1,to:2,port:0,output:0,name:null}]},truncated:false,events:[
 {step:0,type:'println',stdout:0,count:1},
 {step:1,type:'emit',node:1,output:0,item:1,parents:[],value:{text:'7',data:7}},
 {step:2,type:'deliver',edge:1,item:1},
 {step:3,type:'view',node:2,item:1,index:0,stdout:1,count:2},
 {step:4,type:'emit',node:2,output:0,item:2,parents:[1],value:{text:'7',data:7}},
 {step:5,type:'close',edge:1}
]};
root.FlowFixtures.push({id:'v2-console',name:'Trace v2 · println et view multiligne',code,trace,stdout:['start','value: 7','observed'],viewLines:['value: 7\nobserved'],hint:'println ne crée aucun jeton ; view écrit deux lignes sans changer la valeur transmise.',provenance:'Trace synthétique v2 · pas une exécution native'});
})(globalThis);
