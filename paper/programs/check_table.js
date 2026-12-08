"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const assert = require("node:assert/strict");

const bytes = fs.readFileSync(path.join(__dirname, "compiler-table.json"));
const t = JSON.parse(bytes);
const fields = [
  ["B", "BR BV BA"], ["D", "I E X Y O GM EM GP EP GW EW"], ["S", "H L l h Z"],
  ["P", "P2 P1"], ["M", "M2 M1"], ["W", "W2 W3 W1"], ["K", "K"]
];
const order = fields.flatMap(([r, s]) => s.split(" ").map(name => [name, r]));
const dx = [-2, 1, 2, 3];
const moves = [2,2,2, 2,2,3,3,1,3,1,3,1,3,1, 3,3,1,1,2, 2,1, 2,1, 2,3,1, -2];
assert.deepEqual(t.letters, order.map(([a,r],j) => [a,r,moves[j]]));
assert.deepEqual(t.ports, dx);
assert.deepEqual(Object.keys(t.roles).sort(), fields.map(a=>a[0]).sort());
const alphabet = 2 ** order.length;
assert.deepEqual(t.physical_alphabet, [0, alphabet-1]);
assert.deepEqual(t.constant_walsh,{child:0,parents:[0,0,0,0],weight:[1,1]});
assert.equal(t.unlisted_walsh_coefficient,0);
const program=t.toy_program;
let pc=program.initial;
const ticks={};
for (let time=1;pc!==program.terminal;time++) {
  assert(time<=program.transitions.length);
  const choices=program.transitions.filter(([state])=>state===pc);
  assert.equal(choices.length,1);
  const [state,event,next]=choices[0];
  assert(!Object.hasOwn(ticks,event));
  ticks[event]=time;
  pc=next;
}
assert.deepEqual(ticks,{mark:1,halt:2});
const bits = Object.fromEntries(order.map(([name], j) => [name, 2**j]));
const encode = a => a.reduce((v,x) => v | (bits[x] || 0), 0);
const labels = a => order.flatMap(([name]) => a & bits[name] ? [name] : []);
const group = Object.fromEntries(order);
const portMasks = dx.map(d => encode(order.filter((_,j) => moves[j] === d).map(v=>v[0])));
for (let j=0;j<4;j++) for (let k=0;k<j;k++) assert.equal(portMasks[j] & portMasks[k], 0);
assert.equal(portMasks.reduce((a,b)=>a|b,0), alphabet-1);

const unitDen = 4096n * (1n+BigInt(t.rows.length));
const scale = unitDen**6n;
assert.equal(unitDen.toString(), t.unit_denominator);
assert.equal(t.option_count, t.rows.length);
const byMask = new Map();
const pricesSeen = new Set();
const gateMask = encode(["BR","I","W2","h"]);
let total = 0n;
for (const line of t.rows) {
  const data = line.split(" ");
  assert.equal(data.length, 6);
  const key = data.pop();
  assert(data.every(a => /^[0-9a-f]+$/.test(a)));
  const [a, ...outputs] = data.map(a=>parseInt(a,16));
  assert(a>0 && a<alphabet);
  outputs.forEach((v,j) => assert(v>=0 && v<alphabet && (v & portMasks[j])===v));
  const all = outputs.reduce((x,y)=>x|y,0);
  assert(all>0);
  const current = labels(a), next = labels(all);
  const roleList = arr => arr.map(x=>group[x]).sort().join("");
  assert.equal(new Set(current.map(x=>group[x])).size,current.length);
  assert.equal(new Set(next.map(x=>group[x])).size,next.length);
  if (a & bits.K) assert.equal(a,bits.K);
  if (all & bits.K) {
    assert.equal(all,bits.K);
    assert(a===bits.K || roleList(current)==="BDMPSW");
  } else {
    assert.equal(roleList(next),roleList(current));
  }
  if (a & bits.BV) assert(!(all & bits.BR));
  if (a & bits.BA) assert(!(all & (bits.BV|bits.BR)));
  if (a & bits.K) assert.equal(outputs[0],bits.K);
  const hi = (all & (bits.h|bits.H)) ? 1 : 0;
  const j = a===bits.K ? 6 : current.length;
  const [numer,denom] = t.prices[key].map(BigInt);
  assert(numer>0n && denom>0n && numer*unitDen**BigInt(j)===BigInt(1+hi)*denom);
  total += BigInt(1+hi)*unitDen**BigInt(6-j);
  pricesSeen.add(key);
  // Sum over all child spins factorizes by bit. At least one factor equals 1-1.
  const walshSum = order.reduce((n,_,i)=>n*((a & (1<<i)) ? 0n : 2n),1n);
  assert.equal(walshSum,0n);
  const bucket = byMask.get(a) || [];
  assert(!bucket.some(o => o.all===all));
  bucket.push({all,hi,outputs});
  byMask.set(a,bucket);
}
assert.deepEqual([...pricesSeen].sort(),Object.keys(t.prices).sort());
assert.equal(2n**BigInt(order.length), BigInt(alphabet));
assert(total*2048n<scale && total*1024n<scale-total && 4n<scale);
assert.deepEqual(t.stencil, [[0,1],[-2,0],[1,0],[2,0],[3,0]]);
let pairs=0, diameter=0;
for (const [cx,cy] of t.stencil) for (const [x,y] of t.stencil) {
  const distance = Math.abs(x-cx)+Math.abs(y-cy);
  if (distance) pairs++;
  diameter = Math.max(diameter,distance);
}
assert.equal(diameter,5);
assert.equal(4*pairs*64,5*1024);

// Negative-space audit: interpret each possible distinct-role tuple as an
// instruction, and compare its full destination set, including dead tuples.
function interpret([b,d,s,p,m,w]) {
  const answer = (...names) => [encode(names)];
  if ((p==="P1" && d!=="EP") || (m==="M1" && d!=="EM") ||
      (w==="W1" && d!=="EW") || (w==="W3" && d!=="X")) return [];
  const rest = [p && "P2", m && "M2", w && "W2"];
  if (b==="BR") {
    if (p || m || w!=="W2" || d!=="I") return [];
    if (!s) return answer(b,d,w);
    if (s!=="h") return [];
    return [encode(["BR","I","H","W2"]),encode(["BV","E","Z","W2"])];
  }
  if (b==="BV") {
    if (s!=="Z" || p || m) return [];
    if (d==="E" && w==="W2") return answer(b,s,"X","W3");
    if (!w && !d) return answer(b,s);
    if (!w && d==="O") return answer("BA",s,"GM");
    return [];
  }
  if (b==="BA") {
    if (s!=="Z") return [];
    if (!d) return answer(b,s,...rest);
    if (d==="EP" && p==="P1") return answer(b,s,"GW",...rest);
    if (d==="EM" && m==="M1") return answer(b,s,"GP",...rest);
    return d==="EW" && p && m && w==="W1" ? answer("K") : [];
  }
  if (!d || d==="I") {
    if (!s || s==="Z") return (d||s||p||m||w) ? answer(d,s,...rest) : [];
    if (p && m) return [];
    const heading = "HL".includes(s);
    const next = m ? "l" : p ? (heading ? "L" : "h") : s;
    return answer(d,next,...rest);
  }
  if (s) return [];
  switch (d) {
    case "E": return [];
    case "X": return w==="W3" && p==="P2" && !m ? answer("Y",...rest) : [];
    case "Y": return m==="M2" ? answer("O",...rest) : [];
    case "O": return answer(d,...rest);
  }
  const index = "PMW".indexOf(d[1]);
  assert(index>=0);
  const input = [p,m,w][index];
  if (d[0]==="G" && !input) return answer(d,...rest);
  if (input !== d[1]+(d[0]==="G" ? "2" : "1")) return [];
  rest[index] = d[1]+"1";
  return answer("E"+d[1],...rest);
}
let examined = 0;
function inspect(tuple) {
  if (tuple.length<6) {
    for (const v of ["",...fields[tuple.length][1].split(" ")]) inspect([...tuple,v]);
    return;
  }
  examined++;
  const a = encode(tuple);
  const listed=(byMask.get(a)||[]).map(o=>o.all);
  assert.deepEqual(listed.sort((x,y)=>x-y),interpret(tuple).sort((x,y)=>x-y));
}
inspect([]);
assert.equal(examined,10368); // includes the implicit constant, separately normalized
assert.deepEqual(byMask.get(bits.K).map(x=>x.all),[bits.K]);
assert.deepEqual([...byMask].filter(([_,r])=>r.length>1).map(([a])=>a),[gateMask]);

// An independent execution in the moving-base frame, one object per role.
function start(p,m) {
  return [["BR",0],["I",0],["h",0],["W2",0],["P2",p],["M2",m]];
}
function step(particles, stop) {
  const destinations = [];
  let gains=0;
  const occupied = new Set(particles.map(a=>a[1]));
  for (const x of occupied) {
    const here=particles.filter(p=>p[1]===x).map(p=>p[0]);
    if (new Set(here).size!==here.length) return null;
    const candidates=byMask.get(encode(here));
    if (!candidates) return null;
    const event=candidates.length===1 ? candidates[0] :
      candidates.find(o=>Boolean(o.all & bits.E)===stop);
    gains+=event.hi;
    for (let i=0;i<4;i++) for (const label of labels(event.outputs[i])) {
      destinations.push([label,x+dx[i]-2]);
    }
  }
  return {particles:destinations,gains};
}
const loc = (particles,label) => particles.find(p=>p[0]===label)?.[1];
let packetTick;
for (const p of [-100,-1,0,1,2,3,100]) for (const m of [-100,-1,0,1,2,3,100]) {
  let state=start(p,m), turned=false;
  for (let tick=1;tick<=18;tick++) {
    const result=step(state,true);
    if (!result) break;
    assert.equal(result.gains,0);
    state=result.particles;
    if (loc(state,"K")!==undefined) {
      assert.deepEqual(state,[["K",-4]]);
      turned=true;
      packetTick=tick;
      break;
    }
  }
  assert.equal(turned,p===ticks.mark && m===ticks.halt);
}
assert.equal(packetTick,14);
for (const laps of [0,1,2,5]) {
  let state=start(1,2), gain=0;
  const k=2*(4*laps+packetTick-1);
  for (let tick=1;tick<=k;tick++) {
    const result=step(state,tick===4*laps+1);
    assert(result);
    gain+=result.gains;
    state=result.particles;
    if (tick<=4*laps && tick%4===0) {
      assert.deepEqual([...state].sort(),start(1,2).sort());
      assert.equal(gain,tick/2);
    }
  }
  assert.deepEqual(state,[["K",-2*k]]);
  assert.equal(gain,2*laps);
}
function gcd(a,b) { while (b) [a,b]=[b,a%b]; return a; }
const divisor=gcd(total,scale);
console.log("PASS exact table sha256",crypto.createHash("sha256").update(bytes).digest("hex"));
console.log("ordinary_roles=6 bits=27 physical_letters=134217728 ports=-2,1,2,3");
console.log("masks_with_options="+byMask.size+" options="+t.rows.length+" branching_masks=1");
console.log("inventory, displacement ports, irreversible phases, gain and clean gate: PASS");
console.log("u=1/"+unitDen+" C=u^6 sum_weights="+(total/divisor)+"/"+(scale/divisor));
console.log("normalized_for_all_parent_letters=1 positive=1 diameter=5 dobrushin_upper=5/64");
console.log("accepted_offsets=1,2 lap_ticks=4 lap_gains=2 first_packet_tick="+packetTick);
console.log("fixed_origin_returns_after_laps=0,1,2,5: PASS");
