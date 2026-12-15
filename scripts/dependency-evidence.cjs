const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const root=path.resolve(__dirname,".."),out=path.join(root,".zeroemit/dependency-evidence");
const digest=buf=>crypto.createHash("sha256").update(buf).digest("hex");
fs.mkdirSync(out,{recursive:true});
for(const [label,base] of [["root",root],["consumer",path.join(root,"examples/svelte-consumer")]]){
 const lock=JSON.parse(fs.readFileSync(path.join(base,"package-lock.json"),"utf8"));
 const packages=[];
 for(const [rel,entry] of Object.entries(lock.packages||{})){
  if(!rel)continue;
  const dir=path.join(base,rel),manifest=path.join(dir,"package.json");
  if(!fs.existsSync(manifest)){packages.push({path:rel,version:entry.version,license:entry.license??null,installed:false,optional:!!entry.optional,dev:!!entry.dev});continue;}
  const pkg=JSON.parse(fs.readFileSync(manifest,"utf8"));
  const documents=[];
  for(const name of fs.readdirSync(dir).filter(n=>/^(licen[cs]e|copying|notice|copyright)([._-]|$)/i.test(n)).sort()){
   const file=path.join(dir,name);
   if(!fs.statSync(file).isFile())continue;
   const data=fs.readFileSync(file),sha256=digest(data),saved=sha256+"-"+name;
   fs.mkdirSync(path.join(out,"license-files"),{recursive:true});
   fs.writeFileSync(path.join(out,"license-files",saved),data);
   documents.push({name,sha256,saved});
  }
  packages.push({path:rel,name:pkg.name,version:pkg.version,license:pkg.license??null,installed:true,dev:!!entry.dev,optional:!!entry.optional,documents});
 }
 fs.writeFileSync(path.join(out,label+"-inventory.json"),JSON.stringify({node:process.version,platform:process.platform,arch:process.arch,packages},null,2)+"\n");
 const installed=packages.filter(p=>p.installed);
 const licenses={};for(const p of installed){const key=JSON.stringify(p.license);licenses[key]=(licenses[key]||0)+1;}
 console.log("DEPENDENCY_INVENTORY "+JSON.stringify({label,installed:installed.length,uninstalled:packages.length-installed.length,licenses,missingMetadata:installed.filter(p=>!p.license).map(p=>p.name+"@"+p.version),missingDocuments:installed.filter(p=>!p.documents.length).map(p=>p.name+"@"+p.version)}));
}

// Vite reports modules in this consumer build, independently of dev flags in npm.
const consumer=path.join(root,"examples/svelte-consumer");
const bundle=JSON.parse(fs.readFileSync(path.join(consumer,"dist/third-party.json"),"utf8"));
const inventory=JSON.parse(fs.readFileSync(path.join(out,"consumer-inventory.json"),"utf8")).packages;
const notices=[fs.readFileSync(path.join(consumer,"node_modules/flowrenderer/NOTICE"),"utf8")];
for(const {name,version,identifier,text} of bundle){
 const record=inventory.find(p=>p.name===name&&p.version===version);
 if(!record||record.license!==identifier||!text?.trim())throw Error("Check bundled licence: "+name);
 notices.push(name+"@"+version+" — "+identifier+"\n\n"+text);
}
for(const name of ["flowrenderer","svelte","@xyflow/svelte","@xyflow/system","elkjs"]){
 if(!bundle.some(pkg=>pkg.name===name))throw Error("Missing bundle evidence for "+name);
}
fs.copyFileSync(path.join(consumer,"dist/third-party.json"),path.join(out,"bundle.json"));
fs.writeFileSync(path.join(out,"bundle-notices.txt"),notices.join("\n\n")+"\n");
console.log("Bundle evidence: "+bundle.length+" packages with licence texts, including FlowRenderer.");
