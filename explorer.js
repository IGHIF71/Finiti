"use strict";
const RELIGIONS = [
 ["all","Any religion"],["christian","Christian (all traditions)"],["catholic","Catholic"],["protestant","Protestant (all traditions)"],["evangelical","Evangelical Protestant"],["mainblack","Mainline / historically Black Protestant"],["otherchristian","Other Christian"],["unaffiliated","Religiously unaffiliated"],["otherfaith","Non-Christian religions (combined)"],["jewish","Jewish"],["muslim","Muslim"],["buddhist","Buddhist"],["hindu","Hindu"],["atheist","Atheist"],["agnostic","Agnostic"]
];
const NATIONAL_ONLY = new Set(["jewish","muslim","buddhist","hindu","atheist","agnostic"]);
const areas=[["10","Delaware"],["11","District of Columbia"],["12","Florida"],["13","Georgia"],["15","Hawaii"],["16","Idaho"],["17","Illinois"],["18","Indiana"],["19","Iowa"],["20","Kansas"],["21","Kentucky"],["22","Louisiana"],["23","Maine"],["24","Maryland"],["25","Massachusetts"],["26","Michigan"],["27","Minnesota"],["28","Mississippi"],["29","Missouri"],["30","Montana"],["31","Nebraska"],["32","Nevada"],["33","New Hampshire"],["34","New Jersey"],["35","New Mexico"],["36","New York"],["37","North Carolina"],["38","North Dakota"],["39","Ohio"],["40","Oklahoma"],["41","Oregon"],["42","Pennsylvania"],["44","Rhode Island"],["45","South Carolina"],["46","South Dakota"],["47","Tennessee"],["48","Texas"],["49","Utah"],["50","Vermont"],["51","Virginia"],["53","Washington"],["54","West Virginia"],["55","Wisconsin"],["56","Wyoming"],["00","United States"],["01","Alabama"],["02","Alaska"],["04","Arizona"],["05","Arkansas"],["06","California"],["08","Colorado"],["09","Connecticut"]];
const ageBands=["18–24","25–34","35–44","45–54","55–64","65+"];
function node(id){return document.getElementById(id)}
function addOpt(select,value,label,disabled=false){const opt=document.createElement("option");opt.value=value;opt.textContent=label;opt.disabled=disabled;select.append(opt)}

const fields={
 ethnicity:[["0","Hispanic / Latino (any race)"],["1","White / Caucasian (non-Hispanic)"],["2","Black / African American (non-Hispanic)"],["3","American Indian / Alaska Native (non-Hispanic)"],["4","Asian (non-Hispanic)"],["5","Native Hawaiian / Pacific Islander (non-Hispanic)"],["6","Other race (non-Hispanic)"],["7","Mixed / multiracial (non-Hispanic)"]],
 education:[["0","Less than high school"],["1","High school / GED"],["2","Some college"],["3","Associate degree"],["4","Bachelor’s degree"],["5","Master’s degree"],["6","Professional degree"],["7","Doctoral / PhD"],["student","Currently studying"]],
 parent:[["1","Own children under 18 in household"],["2","No own children under 18 in household"]],
 genderIdentity:[["transgender","Transgender (all identities)"],["transwomen","Trans women"],["transmen","Trans men"],["transnonbinary","Nonbinary (transgender-identifying only)"]],
 orientation:[["straight","Straight"],["gay","Gay / lesbian (combined)"],["bi","Bisexual"],["other","Other orientation (combined)"]],
 height:[["0","Under 5′0″"],["1","5′0″ – under 5′4″"],["2","5′4″ – under 5′8″"],["3","5′8″ – under 6′0″"],["4","6′0″ – under 6′4″"],["5","6′4″ or above"]],
 cigarettes:[["never","Never (fewer than 100 lifetime cigarettes)"],["former","Former smoker"],["some","Some days"],["daily","Every day"]],
 vaping:[["never","Never used"],["notnow","Former user"],["some","Some days"],["daily","Every day"]],
 cannabis:[["none","None in past 30 days"],["any","Any use in past 30 days"],["some","1–29 days in past 30 days"],["daily","Every day in past 30 days"]],
 drinking:[["none","No drinking in past 30 days"],["less","1–3 days/month"],["weekly","4–29 days/month or 1–6 days/week"],["daily","Daily"]],
 fitness:[["yes","Any exercise in past 30 days"],["no","No exercise in past 30 days"]],
 politics:[["liberal","Liberal"],["moderate","Moderate"],["conservative","Conservative"]]
};
const surveyFields=["genderIdentity","orientation","height","cigarettes","vaping","cannabis","drinking","fitness","politics"];
async function api(q,signal){
 const r=await fetch("/.netlify/functions/explore",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(q),signal});
 const d=await r.json();if(!r.ok)throw Error(d.error||"Estimate unavailable");return d;
}
function initialize(){
 const E=id=>node(id), area=E("area"), sex=E("sex"),mode=E("mode"),min=E("min-age"),max=E("max-age"),notice=E("result-request-status");
 const advanced=["religion",...Object.keys(fields)];
 let request=0, availabilityRequest=0, cityRequest=0, controller,cityTimer;
 addOpt(area,"00","United States");areas.filter(([k])=>k!=="00").sort((a,b)=>a[1].localeCompare(b[1])).forEach(([k,n])=>addOpt(area,k,n));
 ageBands.forEach((a,i)=>{addOpt(min,String(i),a);addOpt(max,String(i),a)});
 function fill(id,opts,allowed=null){
  const el=E(id),prior=el.value;el.replaceChildren();addOpt(el,"all","Any / no preference");
  opts.forEach(([k,n])=>{const unavailable=allowed!==null&&!allowed.includes(k);addOpt(el,k,n+(unavailable?" — unavailable":""),unavailable)});
  el.value=Array.from(el.options).some(o=>o.value===prior&&!o.disabled)?prior:"all";
  el.disabled=allowed!==null&&allowed.length===0;
 }
 function dirty(){
  request++;controller?.abort();E("result-main").hidden=true;E("result-breakdown").hidden=true;notice.hidden=false;notice.textContent="Preferences updated. Apply filters to see your estimate.";
 }
 async function refreshAvailability(){
  const id=++availabilityRequest,local=mode.value!=="state";
  E("advanced-controls").hidden=local;E("local-help").hidden=!local;
  E("city-controls").hidden=mode.value!=="city";E("zip-controls").hidden=mode.value!=="zip";E("area-label").hidden=mode.value==="zip";E("area-help").hidden=mode.value==="zip";
  area.options[0].disabled=mode.value==="city";if(mode.value==="city"&&area.value==="00")area.value="13";
  if(local){for(const k of advanced)E(k).value="all";return}
  fill("religion",RELIGIONS.filter(([k])=>k!=="all"),RELIGIONS.filter(([k])=>k!=="all"&&(area.value==="00"||!NATIONAL_ONLY.has(k))).map(([k])=>k));
  fill("parent",fields.parent,sex.value==="female"?["1","2"]:[]);
  E("availability").textContent="Checking survey coverage…";E("apply-filters").disabled=true;
  try{
   const d=await api({action:"options",area:area.value,sex:sex.value});if(id!==availabilityRequest)return;
   for(const k of surveyFields)fill(k,fields[k],d.options[k]||[]);
   E("availability").textContent="Unavailable options are disabled. Height and political ideology are national-only; select United States to explore them. Gender identity requires Any Census sex.";
  }catch(e){if(id!==availabilityRequest)return;for(const k of surveyFields)fill(k,fields[k],[]);E("availability").textContent="Survey coverage could not be loaded. Try changing the state or refreshing."}
  finally{if(id===availabilityRequest)E("apply-filters").disabled=false}
 }
 function resetCities(){cityRequest++;E("city-query").value="";E("city-place").replaceChildren();addOpt(E("city-place"),"","Search above");E("city-help").textContent="Enter at least two letters."}
 async function searchCities(){
  const token=++cityRequest,query=E("city-query").value.trim();E("city-place").replaceChildren();addOpt(E("city-place"),"","Choose a city");
  if(query.length<2){E("city-help").textContent="Enter at least two letters.";return}
  E("city-help").textContent="Searching…";
  try{const d=await api({action:"cities",area:area.value,query});if(token!==cityRequest)return;d.places.forEach(p=>addOpt(E("city-place"),p.id,p.name));E("city-help").textContent=d.places.length?"Select a city from the results.":"No Census places found. Try a different name."}
  catch(e){if(token===cityRequest)E("city-help").textContent="City search unavailable. Please retry."}
 }
 async function render(){
  const id=++request;controller?.abort();controller=new AbortController();
  notice.hidden=false;notice.textContent="Calculating your estimate…";E("result-main").hidden=true;E("result-breakdown").hidden=true;
  const q={area:area.value,mode:mode.value,place:mode.value==="zip"?E("zip").value.trim():E("city-place").value,sex:sex.value,min:Number(min.value),max:Number(max.value),status:E("status").value};
  for(const k of advanced)q[k]=mode.value==="state"?E(k).value||"all":"all";
  try{
   const r=await api(q,controller.signal);if(id!==request)return;
   E("result-area").textContent=r.area+" · adults 18+";
   E("result-type").textContent=r.shares.length?"Illustrative demographic estimate":"Estimated adults matching demographic filters";
   E("result-number").textContent=r.estimate;E("result-summary").textContent=r.source+(r.shares.length?" + separately measured survey shares.":".");
   E("base-number").textContent=r.base;E("total-number").textContent=r.total;E("religion-metric").hidden=true;
   const note=E("model-note");note.hidden=!r.shares.length;
   note.textContent=r.shares.length?"Illustrative only: the selected survey shares are multiplied into the Census count, assuming independence and equal subgroup prevalence. Actual counts can differ substantially. Shares used: "+r.shares.map(s=>s.name+" "+s.percent+"% ("+s.source+")").join("; ")+".":"";
   const bars=E("age-bars");bars.replaceChildren();r.bars.forEach(b=>{
    const row=document.createElement("div");row.className="age-bar";const label=document.createElement("span");label.textContent=b.age;const track=document.createElement("div");track.className="age-track";track.setAttribute("aria-hidden","true");const fill=document.createElement("div");fill.className="age-fill";fill.style.width=b.width+"%";track.append(fill);const value=document.createElement("strong");value.textContent=b.value;row.append(label,track,value);bars.append(row)
   });
   E("result-main").hidden=false;E("result-breakdown").hidden=false;notice.hidden=true;
  }catch(e){if(id===request&&e.name!=="AbortError")notice.textContent=e.message||"Could not calculate estimate. Try again."}
 }
 async function reset(){
  mode.value="state";area.options[0].disabled=false;area.value="00";sex.value="all";min.value="0";max.value="5";E("status").value="unmarried";E("zip").value="";resetCities();
  for(const k of advanced)E(k).value="all";await refreshAvailability();render()
 }
 for(const [k,v] of Object.entries(fields))fill(k,v);
 mode.addEventListener("change",()=>{dirty();resetCities();E("apply-filters").disabled=false;refreshAvailability()});
 area.addEventListener("change",()=>{dirty();resetCities();refreshAvailability()});
 sex.addEventListener("change",()=>{dirty();refreshAvailability()});
 min.addEventListener("change",()=>{if(+min.value>+max.value)max.value=min.value;dirty()});
 max.addEventListener("change",()=>{if(+max.value<+min.value)min.value=max.value;dirty()});
 E("city-query").addEventListener("input",()=>{dirty();cityRequest++;clearTimeout(cityTimer);E("city-place").replaceChildren();addOpt(E("city-place"),"","Searching…");cityTimer=setTimeout(searchCities,250)});
 E("zip").addEventListener("input",dirty);E("city-place").addEventListener("change",dirty);
 for(const k of ["status",...advanced])E(k).addEventListener("change",dirty);
 E("apply-filters").addEventListener("click",render);E("reset").addEventListener("click",reset);
 E("load-state").hidden=true;E("explorer-panel").hidden=false;reset();
}
document.addEventListener("DOMContentLoaded",initialize);
