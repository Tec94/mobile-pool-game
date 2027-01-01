// Does spin save option B of callit-repost (Dec 17: the 3 in the far corner, the white drops in the side)? node reels/story/maker/spin-check.mjs <part> <parts>, e.g. 0 1
import { run, noisy, table, shotOf } from '../../tools/sweep.mjs';
const SA = await import('../../../src/ai/shot-ai.ts'); const tier=n=>SA.TIERS.find(t=>t.name===n);
const balls={0:[0.6375005929134979,0.5148070264202255],3:[0.9251031669486302,0.3810457412999826]}, base=-27.1672;
const L=0.33, S={'no spin':[0,0],'draw 1/2':[0,-L/2],'draw full':[0,-L],'follow 1/2':[0,L/2],'follow full':[0,L],'left half':[-L/2,0],'left full':[-L,0],'right half':[L/2,0],'right full':[L,0],'draw+left':[-L*.7,-L*.7],'draw+right':[L*.7,-L*.7]};
const { B, ids } = table({balls,aim:0,power:0.4,tip:[0,0]}); const names=Object.keys(S).filter((_,i)=>i%+process.argv[3]===+process.argv[2]);
for (const n of names) for (const power of [0.25,0.3,0.4,0.5,0.65,0.8]) { const tip=S[n]; let pot=[],ok=[];
  for (let d=-4;d<=4;d+=0.1){ const r=run(B,ids,shotOf({balls,aim:base+d,power,tip})); const p=r.pots.some(q=>q.ball===3&&q.pocket===1); if(p){pot.push(base+d); if(!r.scratch) ok.push(base+d);} }
  const src=ok.length?ok:pot; if(!src.length){ console.log(n,power,'no pot in corner'); continue; } const aim=src[src.length>>1], sh=shotOf({balls,aim,power,tip}); const rate=(t,k)=>{ const q=SA.rng(7); let g=0,s=0; for(let i=0;i<k;i++){ const r=run(B,ids,noisy(sh,tier(t),q)); const p=r.pots.some(q=>q.ball===3&&q.pocket===1); g+=p&&!r.scratch; s+=r.scratch; } return [Math.round(100*g/k),Math.round(100*s/k)]; };
  const P=rate('Pro',200), R=rate('Regular',200); console.log(n.padEnd(11),power,'pot',(pot.length/10).toFixed(1)+'deg','clean',(ok.length/10).toFixed(1)+'deg','aim',aim.toFixed(1),'Pro clean/scratch',P.join('/'),'Regular',R.join('/')); }
