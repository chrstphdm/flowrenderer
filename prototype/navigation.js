/* View-only semantic zoom and graph inspection. No replay or operator semantics. */
(function(root){'use strict';
function level(scale,previous=null){
 if(!Number.isFinite(scale)||scale<=0)return 'overview';
 if(previous==='detail'&&scale>=.63)return 'detail';
 if(previous==='compact'&&scale>=.29&&scale<=.77)return 'compact';
 if(previous==='overview'&&scale<=.37)return 'overview';
 return scale>=.7?'detail':scale>=.33?'compact':'overview';
}
function edgeStats(plan,frame){const result=new Map(plan.edges.map(e=>[e.id,{pending:0,closed:frame.closed.has(e.id)}]));for(const t of frame.tokens)if(t.place==='edge'&&result.has(t.edge))result.get(t.edge).pending++;return result;}
function width(pending){return 2.4+Math.min(5,Math.log2(1+Math.max(0,pending))*1.15);}
// Ancestors and descendants are independent directed traversals. Never include a sibling just because it has a common ancestor.
function dependencies(plan,id){const nodes=new Map(),edges=new Map();if(!plan.nodes.some(n=>n.id===id))return{nodes,edges};nodes.set(id,'selected');for(const direction of ['upstream','downstream']){const seen=new Set([id]),todo=[id];while(todo.length){const n=todo.pop();for(const e of plan.edges){const from=direction==='upstream'?e.to:e.from,to=direction==='upstream'?e.from:e.to;if(from!==n)continue;edges.set(e.id,direction);if(!seen.has(to)){seen.add(to);nodes.set(to,direction);todo.push(to)}}}}return{nodes,edges};}
const api={level,edgeStats,width,dependencies};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.FlowNavigation=api;
})(globalThis);
