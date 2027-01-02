// The 5, called top right, rattles in the jaws (two contacts) and ends in another corner; the 2 is a plain next pot and Sam has one too. node rule-slop-counts.mjs [seed] [want] [secs]
import { D, HOLES, play, HOUSE } from '../../../tools/lib.mjs';
import { go, pot, rng, r4, ghostAng, dress } from './kit_b.mjs';
const [seed='1', want='6', secs='50'] = process.argv.slice(2), U = rng(seed), t0 = Date.now(), C=[0,0,0,0,0,0]; let n=0;
// quick look: the 5's first two rail contacts must be in the jaws of hole h; stop the stroke as soon as they are not
function rattles(b, aim, p, h) { const S=[0,5].map(i=>({x:b[i][0],y:b[i][1],vx:0,vy:0,wx:0,wy:0,wz:0,on:true})); let hits=0, ok=false;
  try { play(S,{ang:aim*D,speed:p*HOUSE.maxSpeed,a:0,b:0},(ev)=>{ for(const e of ev){ if(e.t==='pocket') throw 1; if(e.t==='rail'&&e.a===1){ if(Math.hypot(e.x-h[0],e.y-h[1])>0.125) throw 1; if(++hits>=2){ok=true; throw 1;} } } }); } catch(x){ if(x!==1) throw x; } return ok; }
const clear=(P)=>P.every(([,x,y])=>{const X=779.9-601*y,Y=1595.6-601*x;return X<215||X>675||Y<255||Y>450});
while (n<+want && Date.now()-t0<secs*1000) {
  const k=1, h=HOLES[k], o=[r4(U(1.0,1.9)),r4(U(0.15,0.97))], c=[r4(U(0.45,1.6)),r4(U(0.12,1.0))]; if(Math.hypot(o[0]-c[0],o[1]-c[1])<0.25) continue;
  const g=r4(ghostAng(c,o,k)/D), cut=Math.abs(((g-Math.atan2(h[1]-o[1],h[0]-o[0])/D+540)%360)-180); if(cut>45) continue; C[0]++;
  for (let da=-1.2; da<=1.2; da+=0.05) for (const p of [0.6,0.75,0.9]) {
    const b={0:c,5:o}; if(!rattles(b,g+da,p,h)) continue; C[1]++;
    const is=(r)=>r.first===5&&r.pots.length===1&&r.pots[0].ball===5&&r.pots[0].k!==k, r=go(b,g+da,p,[0,0],10); if(!is(r)) continue; C[2]++;
    const ph=HOLES[r.pots[0].k]; if(ph[0]>0.5&&ph[0]<1.8) continue; if(r.pots[0].t>4.3||!clear([...r.paths[5],...r.paths[0]].filter(q=>q[0]<=r.rails.find(v=>v[0]===5)[3]+0.1))) continue; C[3]++;
    const sure=[-0.03,0.03].filter(x=>is(go(b,g+da+x,p))).length;
    const BOX=[[240,275,650,430],[180,1040,720,1290]];
    for(let j=0;j<25;j++){ const PP=[...r.paths[0],...r.paths[5]], t=dress(U,b,PP,[2],BOX,0.1); if(!t) break; const E={0:r.end[0],2:t[2]}, y=pot(E,2,{powers:[0.4,0.5],off:0.3}); if(!y||y.cut>30||y.t>5) continue;
      const z=go(E,y.aim,y.power,[0,0],10), F=dress(U,t,[...PP,...z.paths[0],...z.paths[2]],[6,8,9,11,14,15],BOX); if(!F) continue; const a=go(F,r4(g+da),p); if(!is(a)) continue; const {5:_,...G}={...F,...a.end}, w=go(G,y.aim,y.power); if(w.scratch||w.pots.length!==1) continue;
      let s=null; for(const id of [9,11,14,15]){ const q=pot(G,id,{powers:[0.45,0.55],off:0.25}); if(q&&q.cut<45&&(!s||q.q<s.q)) s={id,...q}; } if(!s) continue;
      n++; console.log(JSON.stringify({k,in:r.pots[0].k,p,aim:r4(g+da),cut:+cut.toFixed(0),sure,potT:r.pots[0].t,t:r.t,rails:r.rails.filter(v=>v[0]===5).map(v=>v.slice(1).map(x=>+x.toFixed(3))),balls:F,G,next:{aim:y.aim,p:y.power,k:y.k,t:w.t},sam:{id:s.id,aim:s.aim,p:s.power,k:s.k,potT:s.potT}})); break; }
    da=9; break;
  }
}
console.error(C);
