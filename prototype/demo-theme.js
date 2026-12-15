/* Host policy for built-in environmental examples only. Not a renderer rule. */
(function(root){'use strict';
function shortLabel(value){
 const v=value?.data;
 const id=(Array.isArray(v?.map)?v.map.find(([k])=>k==='tile')?.[1]:null)??(Array.isArray(v)?v[0]:typeof v==='string'?v.match(/^[A-Z]\d\d/)?.[0]:null);
 return typeof id==='string'&&Object.hasOwn(root.FlowColors,id)?id:undefined;
}
for(const example of root.FlowFixtures)if(example.id!=='v2-console')example.presentation={shortLabel};
})(globalThis);
