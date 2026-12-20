const test = require("node:test");
const assert = require("node:assert/strict");
const {words,plan,prompt,normalize,defaults} = require("../core.js");
const fresh=()=>JSON.parse(JSON.stringify(defaults));
test("counts Devanagari, Latin, and numeric words",()=>assert.equal(words("रिगी टीवी offers 5 shows!"),5));
test("allocates every tenth of a second with no gaps",()=>{
 const p=fresh();p.duration=23.7;const r=plan(p);
 assert.equal(r.total,23.7);assert.equal(r.shots[0].start,0);
 r.shots.slice(1).forEach((s,i)=>assert.equal(s.start,r.shots[i].end));
 assert.equal(r.shots.at(-1).end,23.7);
});
test("does not shrink a dialogue to meet an unrealistic duration",()=>{
 const p=fresh();p.duration=1;const r=plan(p);
 assert.equal(r.exceeds,true);assert.ok(r.total>1);
 const text=prompt(p);assert.match(text,/TIMING WARNING/);p.shots.forEach(s=>assert.ok(text.includes(s.dialogue)));
});
test("keeps mixed-language punctuation and line breaks intact",()=>{
 const p=fresh();p.shots[0].dialogue="  क्या?\nYes — बिल्कुल!  ";
 assert.ok(prompt(p).includes(p.shots[0].dialogue));
});
test("allows a silent insert with positive duration",()=>{
 const p=fresh();p.shots=[{camera:"Insert",dialogue:"",hold:0,speaker:"",action:"Phone"}];p.duration=1;
 assert.equal(plan(p).shots[0].duration,1);assert.match(prompt(p),/No dialogue\./);
});
test("rejects invalid target, speech rate, shots and action duration",()=>{
 for(const [key,value] of [["duration",-1],["rate",0],["shots",[]]])assert.throws(()=>plan({...fresh(),[key]:value}));
 const p=fresh();p.shots[0].hold=-1;assert.throws(()=>plan(p));
 assert.throws(()=>normalize(null));assert.throws(()=>normalize({duration:20,rate:160,shots:[null]}));
});
test("project JSON can be imported without changing its content",()=>assert.deepEqual(normalize(JSON.parse(JSON.stringify(fresh()))),fresh()));
test("planned minimum preserves individually estimated speech and action time",()=>{
 const p=fresh();p.duration=1;const r=plan(p);
 r.shots.forEach((s,i)=>assert.ok(s.duration+1e-9>=s.count*60/p.rate+p.shots[i].hold));
});
