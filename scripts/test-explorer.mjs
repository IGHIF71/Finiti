import assert from "node:assert/strict";
import handler from "../netlify/functions/explore.mjs";
const base={area:"13",mode:"state",sex:"all",min:0,max:5,status:"unmarried",religion:"all"};
async function send(q){const r=await handler(new Request("https://example.test",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(q)}));return [r.status,await r.json()]}
const [code,res]=await send(base);assert.equal(code,200);assert.equal(res.area,"Georgia");assert.equal(res.shares.length,0);
const [p,prs]=await send({...base,ethnicity:"2",education:"4"});assert.equal(p,200);assert.match(prs.source,/PUMS/);
assert.equal((await send({...base,parent:"1"}))[0],400);
assert.equal((await send({...base,sex:"female",parent:"1"}))[0],200);
const [c,cs]=await send({action:"cities",area:"13",query:"Atlanta"});assert.equal(c,200);const atl=cs.places.find(x=>x.name.startsWith("Atlanta city"));assert.ok(atl);
assert.equal((await send({...base,mode:"city",place:atl.id}))[0],200);
assert.equal((await send({...base,mode:"zip",place:"30032"}))[0],200);
assert.equal((await send({...base,mode:"zip",place:"30032",ethnicity:"1"}))[0],400);
const [m,mr]=await send({...base,cigarettes:"never",orientation:"bi",genderIdentity:"transmen"});assert.equal(m,200);assert.equal(mr.shares.length,3);
assert.equal((await send({...base,area:"47",cigarettes:"daily"}))[0],400);
assert.equal((await send({...base,height:"2"}))[0],400);
assert.equal((await send({...base,area:"00",height:"2",politics:"moderate"}))[0],200);
assert.equal((await handler(new Request("https://example.test"))).status,405);
console.log("Explorer API tests passed.");
