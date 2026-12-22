import data from "../../data/demographics.json" with { type: "json" };

function calculate(data, areaCode, sex, min, max, status, religion) {
 const area = data.areas[areaCode];
 if (!area || !Number.isInteger(min) || !Number.isInteger(max) || min < 0 || max >= data.ageBands.length || min > max) throw Error("Invalid filters");
 const sexIndexes = sex === "all" ? [0,1] : [data.sex.indexOf(sex)];
 const statuses = status === "all" ? data.status : status === "unmarried" ? ["never","widowed","divorced"] : [status];
 if (sexIndexes.includes(-1) || statuses.some(s=>!data.status.includes(s))) throw Error("Invalid demographic filters");
 const byAge = data.ageBands.map((_,i)=>i < min || i > max ? 0 : sexIndexes.reduce((sum,s)=>sum+statuses.reduce((total,m)=>total+area.counts[s][data.status.indexOf(m)][i],0),0));
 const base = byAge.reduce((a,b)=>a+b,0);
 const total = area.counts.flat(2).reduce((a,b)=>a+b,0);
 let share = null;
 if (religion !== "all") {
  share = religion === "protestant" ? Math.round((area.religion.evangelical + area.religion.mainblack)*10)/10 : area.religion[religion];
  if (!Number.isFinite(share)) throw Error("Religious share not available for this area");
 }
 return {base,total,byAge,share,estimate:share===null?base:base*share/100};
}
const fmt = new Intl.NumberFormat("en-US");
function rounded(n) {
 if (n===0) return "0";
 if (n<100) return "<100";
 return fmt.format(Math.round(n/(n>=100000?1000:100))*(n>=100000?1000:100));
}

const allowedSex = new Set(["all","male","female"]);
const allowedStatus = new Set(["all","unmarried","never","widowed","divorced","separated","married"]);
const allowedReligion = new Set(["all","christian","catholic","protestant","evangelical","mainblack","otherchristian","unaffiliated","otherfaith","jewish","muslim","buddhist","hindu","atheist","agnostic"]);
function json(body,status=200,extra={}) {
 return new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff",...extra}});
}
export default async function handler(request) {
 if(request.method!=="POST")return json({error:"Method not allowed"},405,{Allow:"POST"});
 if(!request.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return json({error:"Expected JSON"},415);
 try {
  const raw=await request.text();
  if(raw.length>1024)return json({error:"Request too large"},413);
  const q=JSON.parse(raw);
  if(!q||typeof q!=="object"||Array.isArray(q)||typeof q.area!=="string"||!Object.hasOwn(data.areas,q.area)||!allowedSex.has(q.sex)||!allowedStatus.has(q.status)||!allowedReligion.has(q.religion))return json({error:"Invalid filters"},400);
  const result=calculate(data,q.area,q.sex,q.min,q.max,q.status,q.religion);
  const peak=Math.max(...result.byAge,1);
  return json({
   area:data.areas[q.area].name,
   estimate:rounded(result.estimate),
   base:rounded(result.base),
   total:rounded(result.total),
   share:result.share,
   religionSample:result.share===null?null:fmt.format(data.areas[q.area].religionSample),
   bars:result.byAge.flatMap((n,i)=>i<q.min||i>q.max?[]:[{age:data.ageBands[i],value:rounded(n),width:Math.round(n/peak*100)}])
  });
 }catch{return json({error:"Invalid or unavailable filters"},400);}
}
