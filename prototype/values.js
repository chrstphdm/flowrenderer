/* Pure graphical description of TraceData; array semantics are not inferred. */
(function(root){'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const clip=(s,n)=>{s=String(s);return s.length>n?s.slice(0,n-1)+'…':s};
function kind(d,hint){if(d===null)return'null';if(Array.isArray(d))return hint==='tuple'?'tuple':'list';if(typeof d==='object'){if(own(d,'path')&&typeof d.path==='string')return'file';if(own(d,'map')&&Array.isArray(d.map))return'map';return'unknown'}return ({string:'string',number:'number',boolean:'boolean'})[typeof d]??'unknown'}
const meta={file:{label:'Fichier',color:'#94b6ce'},map:{label:'Map · clés et valeurs',color:'#c6b0dc'},list:{label:'Liste / tableau',color:'#a9c5df'},tuple:{label:'Tuple (annotation)',color:'#a9c5df'},string:{label:'Chaîne',color:'#b7d4a0'},number:{label:'Nombre',color:'#edcc83'},boolean:{label:'Booléen',color:'#9fd1be'},null:{label:'Null',color:'#ccd0d1'},unknown:{label:'Valeur non reconnue',color:'#ccd0d1'}};
function brief(d,hint){const k=kind(d,hint);if(k==='file')return d.path.split(/[\\/]/).at(-1);if(k==='map')return `${d.map.length} clés`;if(k==='list'||k==='tuple')return `${d.length} él.`;if(k==='null')return 'null';if(k==='unknown')return '?';return String(d)}
function descriptor(d,hint){const k=kind(d,hint);return {kind:k,...meta[k],labelText:brief(d,hint),width:54,height:28}}
function svg(d,hint){const q=descriptor(d,hint),k=q.kind,c=q.color;const r=(x,y,w,h,fill,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;const p=(path,fill,extra='')=>`<path d="${path}" fill="${fill}" ${extra}/>`;const t=(x,y,s,size=10,anchor='middle')=>`<text x="${x}" y="${y}" font-family="monospace" font-size="${size}" text-anchor="${anchor}" font-weight="600" fill="#263a3c">${esc(s)}</text>`;const line='stroke="#56736f" stroke-width="1.1"';let out='';
 if(k==='file'){out=p('M-25 -14H14L25 -3V14H-25Z', '#f4f8fa',line+' class="frame"')+p('M14 -14V-3H25',c,line)+r(-23,9,46,3,c)+t(0,3,clip(q.labelText,8),9)}
 else if(k==='map'){out=r(-26,-13,52,26,'#f9f5fc',line+' class="frame"')+r(-25,-12,50,5,c)+r(-21,-3,3,3,'#9377b0')+r(-21,4,3,3,'#9377b0')+r(-15,-3,10,3,'#c6b0dc')+r(-15,4,10,3,'#c6b0dc')+t(8,5,clip(`${d.map.length} clés`,6),8)}
 else if(k==='list'){out=r(-23,-14,48,24,c,line)+r(-26,-10,52,24,'#edf5fb',line+' class="frame"')+p('M-20 -5H-23V9H-20 M20 -5H23V9H20','none',line)+t(0,5,d.length&&['string','number','boolean'].includes(typeof d[0])?clip(String(d[0]),4)+' ·'+d.length:`${d.length} él.`,9)}
 else if(k==='tuple'){out=r(-26,-10,52,22,'#f3f7fa',line+' class="frame"');for(let i=0;i<Math.min(3,d.length);i++){out+=r(-23+i*15,-7,13,16,i%2? '#edd9a6':c,line)}out+=t(0,-12,`${d.length} él.`,9)}
 else {const fill=k==='number'?'#fff5dc':k==='string'?'#eff7e8':k==='boolean'?'#edf8f2':'#f1f3f3';out=r(-26,-12,52,24,fill,line+' class="frame" rx="'+(k==='string'?5:1)+'"')+r(-24,8,48,3,c)+t(0,3,clip(k==='string'?'"'+q.labelText+'"':q.labelText,8),10);if(k==='null')out+=p('M-21 -8L-16 -3M-16 -8L-21 -3','none',line)}
 return out;
}
function tree(d,hint,depth=0){const k=kind(d,hint);if(depth>=5)return '<span class="muted">… profondeur supplémentaire (voir JSON)</span>';if(k==='map'||k==='list'||k==='tuple'){const items=k==='map'?d.map:d.map((v,i)=>[i,v]);return '<div class="data-type">'+esc(meta[k].label)+' · '+items.length+'</div><dl class="data-tree">'+items.slice(0,30).map(([key,v])=>'<div><dt>'+esc(key)+'</dt><dd>'+tree(v,undefined,depth+1)+'</dd></div>').join('')+(items.length>30?'<div class="muted">… '+(items.length-30)+' autres entrées</div>':'')+'</dl>'}return '<span class="data-leaf" data-type="'+k+'">'+esc(k==='string'?JSON.stringify(d):k==='file'?d.path:brief(d,hint))+'</span>'}
root.FlowValues={kind,descriptor,svg,tree,meta};if(typeof module!=='undefined')module.exports=root.FlowValues;
})(globalThis);
