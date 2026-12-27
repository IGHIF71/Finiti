import data from "../../data/demographics.json" with {type:"json"};
import survey from "../../data/survey.json" with {type:"json"};
import {readFileSync} from "node:fs";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {gunzipSync} from "node:zlib";
const cache=new Map();
function shard(kind,key){
 const k=kind+"/"+key;
 if(cache.has(k))return cache.get(k);
 let raw;
 for(const root of [process.cwd(),fileURLToPath(new URL("../../",import.meta.url))]){
  try{raw=readFileSync(join(root,"data",kind+"_shards",key+".txt"),"utf8");break}catch{}
 }
 if(!raw)return [];
 const rows=JSON.parse(gunzipSync(Buffer.from(raw,"base64")).toString("utf8"));
 if(cache.size>=12)cache.delete(cache.keys().next().value);
 cache.set(k,rows);return rows;
}
const fmt=new Intl.NumberFormat("en-US");
function rounded(n){if(n===0)return "0";if(n<100)return "<100";const step=n>=100000?1000:100;return fmt.format(Math.round(n/step)*step)}
const categories={
 ethnicity:["0","1","2","3","4","5","6","7"],education:["0","1","2","3","4","5","6","7","student"],parent:["1","2"],
 religion:["christian","catholic","protestant","evangelical","mainblack","otherchristian","unaffiliated","otherfaith","jewish","muslim","buddhist","hindu","atheist","agnostic"],
 cigarettes:["daily","some","former","never"],vaping:["daily","some","notnow","never"],
 drinking:["none","less","weekly","daily"],fitness:["yes","no"],cannabis:["none","any","some","daily"],
 orientation:["gay","straight","bi","other"],genderIdentity:["transgender","transwomen","transmen","transnonbinary"],height:["0","1","2","3","4","5"],politics:["liberal","moderate","conservative"]
};
const modelFields=["cigarettes","vaping","drinking","fitness","cannabis","orientation","genderIdentity","height","politics"];
const labels={cigarettes:"Cigarette smoking",vaping:"Vaping",drinking:"Drinking",fitness:"Exercise",cannabis:"Cannabis use",orientation:"Sexual orientation",genderIdentity:"Gender identity",height:"Measured height",politics:"Political ideology",religion:"Religion"};
function options(area,sex){
 const d=survey[area]||{};
 return Object.fromEntries(modelFields.map(k=>[k,Object.keys(k==="genderIdentity"&&sex!=="all"?{}:d[k==="height"?"height_"+sex:k]||{})]));
}
function error(message){throw Error(message)}
function getArea(q){
 const area=data.areas[q.area];
 if(!area)error("Choose a valid state or United States.");
 const mode=q.mode||"state";
 if(mode==="state")return {name:area.name,counts:area.counts.flat(2),local:false};
 if(mode==="city"&&q.area!=="00"&&/^\d{7}$/.test(q.place||"")&&q.place.startsWith(q.area)){
  const row=shard("local",q.area).find(r=>r[0]===q.place);
  if(row)return {name:row[1],counts:row[2],local:true};
 }
 if(mode==="zip"&&/^\d{5}$/.test(q.place||"")){
  const row=shard("local","z"+q.place.slice(0,2)).find(r=>r[0]===q.place);
  if(row)return {name:"ZIP area "+row[0],counts:row[2],local:true};
 }
 error("No Census data for this place. Choose a listed city or a valid five-digit ZIP area.");
}
function calculate(q){
 const ar=getArea(q);
 if(!["all","male","female"].includes(q.sex)||!["all","unmarried",...data.status].includes(q.status)||!Number.isInteger(q.min)||!Number.isInteger(q.max)||q.min<0||q.max>5||q.min>q.max)error("Invalid demographic filters.");
 for(const [k,vals] of Object.entries(categories)){q[k]??="all";if(q[k]!=="all"&&!vals.includes(q[k]))error("Invalid filter: "+k)}
 const advanced=["ethnicity","education","parent"].some(k=>q[k]!=="all");
 if(ar.local&&Object.keys(categories).some(k=>q[k]!=="all"))error("City and ZIP estimates support age, Census sex and marital status only. Choose state or U.S. for other filters.");
 if(q.parent!=="all"&&q.sex!=="female")error("The Census own-children measure is available only for females in households. Choose Female.");
 const sexes=q.sex==="all"?[0,1]:[data.sex.indexOf(q.sex)];
 const statuses=q.status==="all"?[0,1,2,3,4]:q.status==="unmarried"?[0,3,4]:[data.status.indexOf(q.status)];
 const byAge=Array(6).fill(0);
 let n=0,total=ar.counts.reduce((a,b)=>a+b,0);
 if(advanced){
  let rows=shard("pums",q.area);
  total=rows.reduce((sum,r)=>sum+r[7],0);
  for(const [s,a,m,r,e,t,p,w,count] of rows){
   if(!sexes.includes(s)||!statuses.includes(m)||a<q.min||a>q.max)continue;
   if(q.ethnicity!=="all"&&r!==Number(q.ethnicity))continue;
   if(q.education==="student"?t!==1:q.education!=="all"&&e!==Number(q.education))continue;
   if(q.parent!=="all"&&p!==Number(q.parent))continue;
   byAge[a]+=w;n+=count;
  }
  if(n<30)error("Too few Census sample records for a reliable estimate. Try broader filters.");
 }else{
  for(let a=q.min;a<=q.max;a++)for(const s of sexes)for(const m of statuses)byAge[a]+=ar.counts[s*30+m*6+a];
 }
 const base=byAge.reduce((a,b)=>a+b,0);
 const shares=[];
 if(q.religion!=="all"){
  const rs=data.areas[q.area].religion;
  const v=q.religion==="protestant"?Math.round((rs.evangelical+rs.mainblack)*10)/10:rs[q.religion];
  if(!Number.isFinite(v))error("This religion is not available for the selected area.");
  shares.push({name:labels.religion,percent:v,source:"Pew 2023–24"});
 }
 for(const k of modelFields){
  if(q[k]==="all")continue;
  if(k==="genderIdentity"&&q.sex!=="all")error("Choose Any Census sex when selecting a transgender identity estimate.");
  const value=survey[q.area]?.[k==="height"?"height_"+q.sex:k]?.[q[k]];
  if(!value)error(labels[k]+" is not available for this geography or subgroup.");
  shares.push({name:labels[k],percent:value[0],source:value[3]|| (k==="height"?"NHANES 2021–23"+(q.sex==="all"?"":" (selected sex)"):k==="politics"?"Gallup 2024":k==="genderIdentity"?"Williams Institute 2025":"CDC BRFSS 2024"+(q.area==="00"?" (49 states + DC, excludes Tennessee)":""))});
 }
 const estimate=shares.reduce((v,s)=>v*s.percent/100,base);
 const peak=Math.max(...byAge,1);
 return {area:ar.name,base:rounded(base),total:rounded(total),estimate:rounded(estimate),shares,
  source:ar.local?"2020–2024 ACS five-year table B12002":advanced?"2024 ACS PUMS weighted joint estimate":"2024 ACS one-year table B12002",
  bars:byAge.flatMap((n,i)=>i<q.min||i>q.max?[]:[{age:data.ageBands[i],value:rounded(n),width:Math.round(n/peak*100)}])};
}
function json(body,status=200,extra={}){return new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff",...extra}})}
export default async function handler(request){
 if(request.method!=="POST")return json({error:"Method not allowed"},405,{Allow:"POST"});
 if(!request.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return json({error:"Expected JSON"},415);
 try{
  const raw=await request.text();if(raw.length>2048)return json({error:"Request too large"},413);
  const q=JSON.parse(raw);if(!q||typeof q!=="object"||Array.isArray(q)||!Object.hasOwn(data.areas,q.area))error("Invalid area.");
  if(q.action==="options"){if(!["all","male","female"].includes(q.sex))error("Invalid sex.");return json({options:options(q.area,q.sex)})}
  if(q.action==="cities"){
   if(q.area==="00"||typeof q.query!=="string"||q.query.length<2||q.query.length>80)return json({places:[]});
   const term=q.query.trim().toLowerCase();if(term.length<2)return json({places:[]});
   const records=shard("local",q.area).filter(r=>r[1].toLowerCase().startsWith(term)).sort((a,b)=>b[2].reduce((x,y)=>x+y,0)-a[2].reduce((x,y)=>x+y,0));
   return json({places:records.slice(0,20).map(([id,name])=>({id,name}))});
  }
  return json(calculate(q));
 }catch(e){return json({error:e instanceof Error?e.message:"Invalid or unavailable filters."},400)}
}
