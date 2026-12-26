const fs=require("node:fs");
const path=require("node:path");
const root=path.join(__dirname,"..");
const dist=path.join(root,"dist");
const files=["index.html","discover.html","explore.html","privacy.html","thank-you.html","styles.css","explorer.css","explorer.js","finiti-logo-transparent.webp","logo.svg"];
fs.rmSync(dist,{recursive:true,force:true});
fs.mkdirSync(dist,{recursive:true});
for(const name of files)fs.copyFileSync(path.join(root,name),path.join(dist,name));
console.log("Published only website assets to dist; source dataset excluded.");
