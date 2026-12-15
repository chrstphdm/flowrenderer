const {cpSync,mkdirSync,rmSync}=require("node:fs");
const {execFileSync}=require("node:child_process");
const {join}=require("node:path");
const root=join(__dirname,".."),dist=join(root,"dist");
rmSync(dist,{recursive:true,force:true});
execFileSync(process.execPath,[require.resolve("typescript/bin/tsc"),"-p",join(root,"tsconfig.json")],{stdio:"inherit"});
mkdirSync(join(dist,"internal"),{recursive:true});
for(const f of ["core","semantics","transitions","navigation","replay"])cpSync(join(root,"prototype",f+".js"),join(dist,"internal",f+".js"));
