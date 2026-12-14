/* Explicit test traces; NOT produced by the Zero Emit simulator or native Nextflow.
 * Reference outputs are separate, copied from Zero Emit conformance/runs.json (26.10.7).
 * Scripts below reproduce selected conformance cases. */
(function(root){'use strict';
const make=root.FlowFixtureBuilder, F=root.FlowFixtures;
const refs={
 'filter-truth':['1','x','[0]','[k:1]','true'],
 'map-null':['1','3'],
 'view-closure':['n=1 next=2','n=2 next=3','n=3 next=4'],
 'fork':['a1','a2','a3','b1','b2','b3'],
 'join-basic':['[A01, sand, 42]','[A02, clay, 18]'],
 'combine':['[1, x, y]','[2, x, y]','[A01, 42, skimmer]','[A01, 42, sorbent]','[B01, 7, skimmer]','[B01, 7, sorbent]'],
 'group-tuple':['[B, [B01, B02]]','[A, [A01, A02]]','[C, [C01]]'],
 'collect-to-list':["['A01', 42, 'B01', 7]",'[3, 1, 2]','[3, 1, 2]',"[['a', 'b'], 'c']",'[[A01, 42], [B01, 7]]','toList of nothing: []'],
 'branch-basic':['big: 30','big: 40','oil: A01 oil 42','oil: B01 oil 10','plastics: [A02, 0, 15]']
};
const fmt=v=>Array.isArray(v)?'['+v.map(fmt).join(', ')+']':v&&Array.isArray(v.map)?'['+v.map.map(([k,a])=>k+':'+fmt(a)).join(', ')+']':String(v);
function src(b,node,vals){return vals.map(v=>({id:b.emit(node,v,[],0,fmt(v)),v}));}
function view(b,edge,node,item,v,display=fmt(v)){b.deliver(edge,item);b.view(node,item,display);return b.emit(node,v,[item],0,fmt(v));}
function add(id,name,code,b,hint,unordered=false){const matches=new Map();for(const n of b.graph.nodes){const k=n.kind;if(!matches.has(k)){const re=new RegExp('\\.'+k+'\\s*(?=\\(|\\{)','g');const positions=[];code.split('\n').forEach((line,i)=>{for(const m of line.matchAll(re))positions.push({line:i+1,column:m.index+2});});matches.set(k,positions);}const pos=matches.get(k).shift();if(pos)Object.assign(n,pos);}F.push({id:'ref-'+id,name:'Conformité · '+name,code,trace:b.trace(),viewLines:b.viewLines,reference:{id,version:'26.10.7',stdout:refs[id],unordered},hint,provenance:'Trace synthétique · sorties comparées au relevé Nextflow 26.10.7'});}
// All source values are emitted before deliveries, as in the simulator's scheduler.
{
 const b=make([['of',2],['filter',3],['view',4]],[[1,2],[2,3]]);const vals=[0,1,'','x',null,[],[0],{map:[]},{map:[['k',1]]},false,true], keep=new Set([1,3,6,8,10]);const a=src(b,1,vals),outs=[];a.forEach(({id,v},i)=>{b.deliver(1,id);if(keep.has(i))outs.push([b.emit(2,v,[id],0,fmt(v)),v]);else b.discard(2,id,'filter')});b.close(1);outs.forEach(([id,v])=>view(b,2,3,id,v));b.close(2);add('filter-truth','filter · valeurs vraies et fausses',`workflow {\n    channel.of(0, 1, '', 'x', null, [], [0], [:], [k: 1], false, true)\n        .filter { v -> v }\n        .view()\n}`,b,'Un filtre peut transmettre [0] tout en écartant 0. Le compteur rouge est un historique, jamais un deuxième channel.');
}
{
 const b=make([['of',2],['map',3],['view',4]],[[1,2],[2,3]]);const a=src(b,1,[1,2,3]);for(const {id,v} of a){b.deliver(1,id);if(v===2)b.discard(2,id,'map-null');else view(b,2,3,b.emit(2,v,[id]),v)}b.close(1);b.close(2);add('map-null','map · résultat null',`workflow {\n    channel.of(1, 2, 3)\n        .map { n -> n == 2 ? null : n }\n        .view()\n}`,b,'Le résultat null ne sort pas ; le motif est différent de filter.');
}
{
 const b=make([['of',2],['view',2]],[[1,2]]);for(const {id,v} of src(b,1,[1,2,3]))view(b,1,2,id,v,`n=${v} next=${v+1}`);b.close(1);add('view-closure','view · texte différent de la donnée',`workflow {\n    channel.of(1, 2, 3).view { n -> "n=\u0024{n} next=\u0024{n + 1}" }\n}`,b,'La console affiche du texte personnalisé, mais les émissions de view restent les nombres 1, 2, 3.');
}
{
 const b=make([['of',2],['map',3],['view',3],['map',4],['view',4]],[[1,2],[2,3],[1,4],[4,5]]);const a=src(b,1,[1,2,3]);for(const {id,v} of a){b.deliver(1,id);view(b,2,3,b.emit(2,'a'+v,[id]),'a'+v);b.deliver(3,id);view(b,4,5,b.emit(4,'b'+v,[id]),'b'+v)}for(let i=1;i<=4;i++)b.close(i);add('fork','channel · plusieurs abonnés',`// conformance: unordered\nworkflow {\n    numbers = channel.of(1, 2, 3)\n    numbers.map { n -> "a\u0024{n}" }.view()\n    numbers.map { n -> "b\u0024{n}" }.view()\n}`,b,'Chaque abonné reçoit chaque valeur. L’entrelacement est illustratif, pas imposé.',true);
}
{
 const b=make([['of',2],['of',3],['join',4],['view',4]],[[1,3,0],[2,3,1],[3,4]]);const a=src(b,1,[['A01','sand'],['A02','clay'],['C09','rock']]),r=src(b,2,[['A02',18],['A01',42],['B01',12]]);for(const t of a)b.deliver(1,t.id);for(let i=0;i<r.length;i++){b.deliver(2,r[i].id);if(i<2){const l=a[1-i],v=[...l.v,r[i].v[1]];view(b,3,4,b.emit(3,v,[l.id,r[i].id],0,fmt(v)),v)}}b.close(1);b.close(2);b.discard(3,a[2].id,'join-unmatched');b.discard(3,r[2].id,'join-unmatched');b.close(3);add('join-basic','join · clés sans partenaire',`// conformance: unordered\nworkflow {\n    left = channel.of(['A01', 'sand'], ['A02', 'clay'], ['C09', 'rock'])\n    right = channel.of(['A02', 18], ['A01', 42], ['B01', 12])\n    left.join(right).view()\n}`,b,'Les clés C09 et B01 ne sont écartées qu’à la fermeture des entrées. Options non couvertes.',true);
}
{
 const b=make([['of',2],['of',3],['combine',4],['view',4],['of',5],['of',5],['combine',5],['view',5]],[[1,3,0],[2,3,1],[3,4],[5,7,0],[6,7,1],[7,8]]);const a=src(b,1,[['A01',42],['B01',7]]),r=src(b,2,['skimmer','sorbent']),c=src(b,5,[1,2]),d=src(b,6,[['x','y']]);for(const [left,right,le,re,node,oe,vo] of [[a,r,1,2,3,3,4],[c,d,4,5,7,6,8]]){for(const t of left)b.deliver(le,t.id);b.close(le);for(const t of right){b.deliver(re,t.id);const emits=left.map(l=>{const v=[...Array.isArray(l.v)?l.v:[l.v],...Array.isArray(t.v)?t.v:[t.v]];return [b.emit(node,v,[l.id,t.id],0,fmt(v)),v]});for(const [i,v] of emits)view(b,oe,vo,i,v)}b.close(re);b.close(oe);}add('combine','combine · produit cartésien',`// conformance: unordered\nworkflow {\n    tiles = channel.of(['A01', 42], ['B01', 7])\n    agents = channel.of('skimmer', 'sorbent')\n    tiles.combine(agents).view()\n    channel.of(1, 2).combine(channel.of(['x', 'y'])).view()\n}`,b,'Les entrées restent disponibles après une émission, même si un port est fermé, jusqu’à la fermeture des deux entrées.',true);
}
{
 const b=make([['of',2],['groupTuple',3],['view',4]],[[1,2],[2,3]]);const a=src(b,1,[['B','B01'],['A','A01'],['B','B02'],['A','A02'],['C','C01']]);a.forEach(t=>b.deliver(1,t.id));b.close(1);const o=[['B',[0,2]],['A',[1,3]],['C',[4]]].map(([k,ix])=>{const v=[k,ix.map(i=>a[i].v[1])];return [b.emit(2,v,ix.map(i=>a[i].id),0,fmt(v)),v]});o.forEach(([id,v])=>view(b,2,3,id,v));b.close(2);add('group-tuple','groupTuple · regroupements par clé',`workflow {\n    channel.of(['B', 'B01'], ['A', 'A01'], ['B', 'B02'], ['A', 'A02'], ['C', 'C01'])\n        .groupTuple()\n        .view()\n}`,b,'En configuration par défaut, attend la fermeture. Chaque sortie conserve uniquement les parents de sa clé.');
}
{
 const code=`// conformance: unordered\nworkflow {\n    channel.of(['A01', 42], ['B01', 7]).collect().view()\n    channel.of(['A01', 42], ['B01', 7]).toList().view()\n    channel.of(3, 1, 2).collect().view()\n    channel.of(3, 1, 2).toList().view()\n    channel.of([['a', 'b'], 'c']).collect().view()\n    channel.fromList([]).collect().view { v -> "collect of nothing: \u0024{v}" }\n    channel.fromList([]).toList().view { v -> "toList of nothing: \u0024{v}" }\n}`;
 const cases=[['collect',[['A01',42],['B01',7]],['A01',42,'B01',7],"['A01', 42, 'B01', 7]"],['toList',[['A01',42],['B01',7]],[['A01',42],['B01',7]],'[[A01, 42], [B01, 7]]'],['collect',[3,1,2],[3,1,2],'[3, 1, 2]'],['toList',[3,1,2],[3,1,2],'[3, 1, 2]'],['collect',[[['a','b'],'c']],[['a','b'],'c'],"[['a', 'b'], 'c']"],['collect',[],null,null],['toList',[],[],'toList of nothing: []']];const ns=[],ls=[];cases.forEach(([kind],i)=>{const a=3*i+1;ns.push([i>=5?'fromList':'of',i+3],[kind,i+3],['view',i+3]);ls.push([a,a+1],[a+1,a+2]);});const b=make(ns,ls),all=cases.map((c,i)=>src(b,3*i+1,c[1]));cases.forEach(([kind,vals,out,display],i)=>{const a=3*i+1,edge=2*i+1,items=all[i];items.forEach(t=>b.deliver(edge,t.id));b.close(edge);if(out!==null)view(b,edge+1,a+2,b.emit(a+1,out,items.map(t=>t.id),0,fmt(out)),out,display);b.close(edge+1);});add('collect-to-list','collect / toList · vide et listes',code,b,'collect aplatit un niveau et n’émet rien sur une entrée vide. toList préserve les collections et émet [] sur entrée vide.',true);
}
{
 const b=make([['fromList',4],['branch',5],['view',14],['view',15],['view',16],['of',17],['branch',18],['view',24]],[[1,2],[2,3,0,0,'oil'],[2,4,0,1,'plastics'],[2,5,0,2,'heavy'],[6,7],[7,8,0,1,'big']]);const a=src(b,1,[['A01',42,0],['A02',0,15],['A03',0,0],['B01',7,3]]),z=src(b,6,[1,2,3,4]);for(const [i,t] of a.entries()){b.deliver(1,t.id);if(i===2)b.discard(2,t.id,'branch-none');else if(i===1)view(b,3,4,b.emit(2,t.v,[t.id],1,fmt(t.v)),t.v,'plastics: '+fmt(t.v));else{const v=t.v[0]+' oil '+(t.v[1]+t.v[2]);view(b,2,3,b.emit(2,v,[t.id],0),v,'oil: '+v)}}b.close(1);b.close(2);b.close(3);b.close(4);for(const t of z){b.deliver(5,t.id);if(t.v<3)b.emit(7,t.v,[t.id],0);else view(b,6,8,b.emit(7,t.v*10,[t.id],1),t.v*10,'big: '+t.v*10)}b.close(5);b.close(6);add('branch-basic','branch · priorité et absence de branche',`// conformance: unordered\nworkflow {\n    def readings = [['A01', 42, 0], ['A02', 0, 15], ['A03', 0, 0], ['B01', 7, 3]]\n    sorted = channel.fromList(readings)\n        .branch { id, oil, plastics ->\n            def total = oil + plastics\n            oil: oil > 0\n                "\u0024{id} oil \u0024{total}"\n            plastics: plastics > 0\n            heavy: total > 100\n        }\n    sorted.oil.view { v -> "oil: \u0024{v}" }\n    sorted.plastics.view { v -> "plastics: \u0024{v}" }\n    sorted.heavy.view { v -> "heavy: \u0024{v}" }\n    channel.of(1, 2, 3, 4)\n        .branch { n ->\n            small: n < 3\n            big: true\n                n * 10\n        }\n        .big\n        .view { v -> "big: \u0024{v}" }\n}`,b,'B01 satisfait oil et plastics : seule la première branche est choisie. A03 est écartée. La branche peut aussi transformer une valeur.',true);
}
root.FlowReferenceOutputs=refs;if(typeof module!=='undefined')module.exports=F;
})(globalThis);
