"use strict";
const RELIGIONS = [
 ["all","Any religion"],["christian","Christian (all traditions)"],["catholic","Catholic"],["protestant","Protestant (all traditions)"],["evangelical","Evangelical Protestant"],["mainblack","Mainline / historically Black Protestant"],["otherchristian","Other Christian"],["unaffiliated","Religiously unaffiliated"],["otherfaith","Non-Christian religions (combined)"],["jewish","Jewish"],["muslim","Muslim"],["buddhist","Buddhist"],["hindu","Hindu"],["atheist","Atheist"],["agnostic","Agnostic"]
];
const NATIONAL_ONLY = new Set(["jewish","muslim","buddhist","hindu","atheist","agnostic"]);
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
function node(id){return document.getElementById(id)}
function addOpt(select,value,label,disabled=false){const opt=document.createElement("option");opt.value=value;opt.textContent=label;opt.disabled=disabled;select.append(opt)}
async function initialize() {
 const panel=node("explorer-panel"),statusNote=node("load-state");
 try {
  const response=await fetch("data/demographics.json");
  if(!response.ok)throw Error("Data unavailable");
  const data=await response.json();
  if(Object.keys(data.areas).length!==52)throw Error("Incomplete dataset");
  const els={area:node("area"),sex:node("sex"),min:node("min-age"),max:node("max-age"),status:node("status"),religion:node("religion")};
  addOpt(els.area,"00",data.areas["00"].name);
  Object.entries(data.areas).filter(([key])=>key!=="00").sort((a,b)=>a[1].name.localeCompare(b[1].name)).forEach(([key,value])=>addOpt(els.area,key,value.name));
  data.ageBands.forEach((age,i)=>{addOpt(els.min,String(i),age);addOpt(els.max,String(i),age)});
  function religionOptions(){
   const previous=els.religion.value;
   els.religion.replaceChildren();
   RELIGIONS.forEach(([key,name])=>addOpt(els.religion,key,name+(NATIONAL_ONLY.has(key)&&els.area.value!=="00"?" (U.S. only)":""),NATIONAL_ONLY.has(key)&&els.area.value!=="00"));
   els.religion.value=RELIGIONS.some(([key])=>key===previous)&&!(NATIONAL_ONLY.has(previous)&&els.area.value!=="00")?previous:"all";
   node("religion-help").textContent=els.area.value==="00"?"Detailed national categories use published Pew estimates.":"Individual non-Christian faiths and atheist/agnostic detail are available in the U.S. view.";
  }
  function render(){
   const min=Number(els.min.value),max=Number(els.max.value);
   const result=calculate(data,els.area.value,els.sex.value,min,max,els.status.value,els.religion.value);
   const area=data.areas[els.area.value];
   node("result-area").textContent=area.name+" · adults 18+";
   node("result-type").textContent=result.share===null?"Estimated adults matching demographic filters":"Illustrative estimate with religion filter";
   node("result-number").textContent=rounded(result.estimate);
   node("result-summary").textContent=result.share===null?"2024 ACS estimates for the selected age, sex and marital status.":"Census demographic estimate multiplied by the area’s overall religious share.";
   node("base-number").textContent=rounded(result.base);
   node("total-number").textContent=rounded(result.total);
   node("religion-metric").hidden=result.share===null;
   node("religion-share").textContent=result.share===null?"":result.share+"%";
   const note=node("model-note");
   note.hidden=result.share===null;
   note.textContent=result.share===null?"":"Illustration only: religion is not jointly measured with these Census filters. This assumes the subgroup has the same religious composition as the overall area; actual counts may differ substantially. Religion survey sample: "+fmt.format(area.religionSample)+" adults.";
   const bars=node("age-bars");
   bars.replaceChildren();
   const peak=Math.max(...result.byAge,1);
   result.byAge.forEach((n,i)=>{
    if(i<min||i>max)return;
    const row=document.createElement("div");row.className="age-bar";
    const label=document.createElement("span");label.textContent=data.ageBands[i];
    const track=document.createElement("div");track.className="age-track";
    const fill=document.createElement("div");fill.className="age-fill";fill.style.width=(n/peak*100)+"%";track.append(fill);track.setAttribute("aria-hidden","true");
    const value=document.createElement("strong");value.textContent=rounded(n);
    row.append(label,track,value);bars.append(row);
   });
  }
  function reset(){els.area.value="00";els.sex.value="all";els.min.value="0";els.max.value=String(data.ageBands.length-1);els.status.value="unmarried";religionOptions();els.religion.value="all";render()}
  els.area.addEventListener("change",()=>{religionOptions();render()});
  els.min.addEventListener("change",()=>{if(Number(els.min.value)>Number(els.max.value))els.max.value=els.min.value;render()});
  els.max.addEventListener("change",()=>{if(Number(els.max.value)<Number(els.min.value))els.min.value=els.max.value;render()});
  [els.sex,els.status,els.religion].forEach(el=>el.addEventListener("change",render));
  node("reset").addEventListener("click",reset);
  reset();statusNote.hidden=true;panel.hidden=false;
 } catch(e){console.error(e);statusNote.textContent="The demographic data could not be loaded. Please refresh or try the sources below.";}
}
if(typeof document!=="undefined")document.addEventListener("DOMContentLoaded",initialize);
if(typeof module!=="undefined")module.exports={calculate,rounded,NATIONAL_ONLY};
