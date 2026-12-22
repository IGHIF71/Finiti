"use strict";
const RELIGIONS = [
 ["all","Any religion"],["christian","Christian (all traditions)"],["catholic","Catholic"],["protestant","Protestant (all traditions)"],["evangelical","Evangelical Protestant"],["mainblack","Mainline / historically Black Protestant"],["otherchristian","Other Christian"],["unaffiliated","Religiously unaffiliated"],["otherfaith","Non-Christian religions (combined)"],["jewish","Jewish"],["muslim","Muslim"],["buddhist","Buddhist"],["hindu","Hindu"],["atheist","Atheist"],["agnostic","Agnostic"]
];
const NATIONAL_ONLY = new Set(["jewish","muslim","buddhist","hindu","atheist","agnostic"]);
const areas=[["10","Delaware"],["11","District of Columbia"],["12","Florida"],["13","Georgia"],["15","Hawaii"],["16","Idaho"],["17","Illinois"],["18","Indiana"],["19","Iowa"],["20","Kansas"],["21","Kentucky"],["22","Louisiana"],["23","Maine"],["24","Maryland"],["25","Massachusetts"],["26","Michigan"],["27","Minnesota"],["28","Mississippi"],["29","Missouri"],["30","Montana"],["31","Nebraska"],["32","Nevada"],["33","New Hampshire"],["34","New Jersey"],["35","New Mexico"],["36","New York"],["37","North Carolina"],["38","North Dakota"],["39","Ohio"],["40","Oklahoma"],["41","Oregon"],["42","Pennsylvania"],["44","Rhode Island"],["45","South Carolina"],["46","South Dakota"],["47","Tennessee"],["48","Texas"],["49","Utah"],["50","Vermont"],["51","Virginia"],["53","Washington"],["54","West Virginia"],["55","Wisconsin"],["56","Wyoming"],["00","United States"],["01","Alabama"],["02","Alaska"],["04","Arizona"],["05","Arkansas"],["06","California"],["08","Colorado"],["09","Connecticut"]];
const ageBands=["18–24","25–34","35–44","45–54","55–64","65+"];
function node(id){return document.getElementById(id)}
function addOpt(select,value,label,disabled=false){const opt=document.createElement("option");opt.value=value;opt.textContent=label;opt.disabled=disabled;select.append(opt)}
async function initialize() {
 const panel=node("explorer-panel"),statusNote=node("load-state");
 try {
  const els={area:node("area"),sex:node("sex"),min:node("min-age"),max:node("max-age"),status:node("status"),religion:node("religion")};
  addOpt(els.area,"00","United States");
  areas.filter(([key])=>key!=="00").sort((a,b)=>a[1].localeCompare(b[1])).forEach(([key,name])=>addOpt(els.area,key,name));
  ageBands.forEach((age,i)=>{addOpt(els.min,String(i),age);addOpt(els.max,String(i),age)});
  function religionOptions(){
   const previous=els.religion.value;
   els.religion.replaceChildren();
   RELIGIONS.forEach(([key,name])=>addOpt(els.religion,key,name+(NATIONAL_ONLY.has(key)&&els.area.value!=="00"?" (U.S. only)":""),NATIONAL_ONLY.has(key)&&els.area.value!=="00"));
   els.religion.value=RELIGIONS.some(([key])=>key===previous)&&!(NATIONAL_ONLY.has(previous)&&els.area.value!=="00")?previous:"all";
   node("religion-help").textContent=els.area.value==="00"?"Detailed national categories use published Pew estimates.":"Individual non-Christian faiths and atheist/agnostic detail are available in the U.S. view.";
  }
  let controller;
  let requestId=0;
  const notice=node("result-request-status");
  async function render(){
   const id=++requestId;
   controller?.abort();
   controller=new AbortController();
   notice.hidden=false;notice.textContent="Calculating your estimate…";
   node("result-main").hidden=true;node("result-breakdown").hidden=true;
   try{
    const response=await fetch("/.netlify/functions/explore",{
     method:"POST",headers:{"Content-Type":"application/json"},signal:controller.signal,
     body:JSON.stringify({area:els.area.value,sex:els.sex.value,min:Number(els.min.value),max:Number(els.max.value),status:els.status.value,religion:els.religion.value})
    });
    if(!response.ok)throw Error("Estimate unavailable");
    const result=await response.json();
    if(id!==requestId)return;
    node("result-area").textContent=result.area+" · adults 18+";
    node("result-type").textContent=result.share===null?"Estimated adults matching demographic filters":"Illustrative estimate with religion filter";
    node("result-number").textContent=result.estimate;
    node("result-summary").textContent=result.share===null?"2024 ACS estimates for the selected age, sex and marital status.":"Census demographic estimate multiplied by the area’s overall religious share.";
    node("base-number").textContent=result.base;
    node("total-number").textContent=result.total;
    node("religion-metric").hidden=result.share===null;
    node("religion-share").textContent=result.share===null?"":result.share+"%";
    const note=node("model-note");
    note.hidden=result.share===null;
    note.textContent=result.share===null?"":"Illustration only: religion is not jointly measured with these Census filters. This assumes the subgroup has the same religious composition as the overall area; actual counts may differ substantially. Religion survey sample: "+result.religionSample+" adults.";
    const bars=node("age-bars");bars.replaceChildren();
    result.bars.forEach(item=>{
     const row=document.createElement("div");row.className="age-bar";
     const label=document.createElement("span");label.textContent=item.age;
     const track=document.createElement("div");track.className="age-track";
     const fill=document.createElement("div");fill.className="age-fill";fill.style.width=item.width+"%";track.append(fill);track.setAttribute("aria-hidden","true");
     const value=document.createElement("strong");value.textContent=item.value;
     row.append(label,track,value);bars.append(row);
    });
    node("result-main").hidden=false;node("result-breakdown").hidden=false;notice.hidden=true;
   }catch(e){
    if(id!==requestId||e.name==="AbortError")return;
    notice.textContent="We couldn’t calculate an estimate right now. Select Apply filters to try again.";
   }
  }
  function reset(){els.area.value="00";els.sex.value="all";els.min.value="0";els.max.value=String(ageBands.length-1);els.status.value="unmarried";religionOptions();els.religion.value="all";render()}
  els.area.addEventListener("change",religionOptions);
  els.min.addEventListener("change",()=>{if(Number(els.min.value)>Number(els.max.value))els.max.value=els.min.value});
  els.max.addEventListener("change",()=>{if(Number(els.max.value)<Number(els.min.value))els.min.value=els.max.value});
  Object.values(els).forEach(el=>el.addEventListener("change",()=>{requestId++;controller?.abort();node("result-main").hidden=true;node("result-breakdown").hidden=true;notice.hidden=false;notice.textContent="Preferences updated. Apply filters to see your estimate.";}));
  node("apply-filters").addEventListener("click",render);
  node("reset").addEventListener("click",reset);
  statusNote.hidden=true;panel.hidden=false;reset();
 } catch(e){statusNote.textContent="The explorer could not be loaded. Please refresh.";}
}
document.addEventListener("DOMContentLoaded",initialize);
