// Six balls in mirror pairs about the long axis, one straight stroke: every ball in its own pocket, the cue ball stays up. Random starts and a hill climb on the real engine. node show-six-one-stroke.mjs [seed] [secs]
import { play, HOLES, HOUSE, L, W, R } from '../../../tools/lib.mjs';
const SA = await import('../../../../src/ai/shot-ai.ts'); const [seed='1',secs='100']=process.argv.slice(2), rnd=SA.rng(+seed), g=()=>Math.sqrt(-2*Math.log(rnd()+1e-12))*Math.cos(6.2832*rnd()), t0=Date.now();
const c=W/2;
// params: cue x, speed, tip b, three balls (x, dy) ; partner mirrored
const balls=(p)=>{const B=[[p[0],c]]; for(let i=0;i<3;i++){const x=p[3+2*i],d=p[4+2*i];B.push([x,c+d],[x,c-d]);} return B;};
const legal=(B)=>{for(let i=0;i<B.length;i++){if(B[i][0]<.05||B[i][0]>L-.05||B[i][1]<.05||B[i][1]>W-.05)return 0;for(let j=i+1;j<B.length;j++)if(Math.hypot(B[i][0]-B[j][0],B[i][1]-B[j][1])<2*R+1e-5)return 0;}return 1;};
export function sc(p){const B=balls(p);if(!legal(B)||p[1]>1||p[1]<.2)return{s:-99};const S=B.map(([x,y])=>({x,y,vx:0,vy:0,wx:0,wy:0,wz:0,on:true}));const pots=[],near=B.map(()=>9);
 const ms=play(S,{ang:0,speed:p[1]*HOUSE.maxSpeed,a:0,b:Math.max(-.33,Math.min(.33,p[2]))},(ev,S,ms)=>{for(const e of ev)if(e.t==='pocket')pots.push([e.a,(ms+1)/1000,HOLES.reduce((m,h,q)=>Math.hypot(h[0]-e.x,h[1]-e.y)<Math.hypot(HOLES[m][0]-e.x,HOLES[m][1]-e.y)?q:m,0)]);if(ms%8===0)S.forEach((b,i)=>{if(b.on&&i)for(const h of HOLES){const d=Math.hypot(b.x-h[0],b.y-h[1]);if(d<near[i])near[i]=d;}});},HOUSE,15000);
 const sc=pots.some(q=>q[0]===0),P=pots.filter(q=>q[0]);const K=new Set(P.map(q=>q[2]));let s=P.length+0.3*K.size-(sc?1.5:0);for(let i=1;i<7;i++)if(S[i].on)s-=Math.min(1,near[i]*1.5);return{s,pots,t:ms/1000};}
if(process.argv[1].endsWith('show-six-one-stroke.mjs')){let best=-99,n=0;while(Date.now()-t0<secs*1000){
 // a start: a tight group near the middle
 const x0=.9+rnd()*.7; let p=[.3+rnd()*.4,.5+rnd()*.5,(rnd()-.5)*.5, x0,R+.0003+rnd()*.02, x0+rnd()*.15,R+.0003+rnd()*.07, x0+rnd()*.2,R+.0003+rnd()*.12];let q=sc(p);n++;if(q.s<-50)continue;let sd=1,st=0;
 while(st<70&&Date.now()-t0<secs*1000){const u=p.map((v,i)=>v+(rnd()<.5?g()*sd*[.03,.06,.06,.01,.005,.01,.01,.01,.01][i]:0)),r=sc(u);if(r.s<-50){st+=.2;continue;}n++;if(r.s>=q.s){if(r.s>q.s+.005)st=0;p=u;q=r;}else st++;sd=rnd()<.5?1:rnd()*.3;}
 if(q.s>best-.3){best=Math.max(best,q.s);console.log(q.s.toFixed(2),q.t,JSON.stringify(q.pots),JSON.stringify(p.map(v=>+v.toFixed(5))));}}
 console.error(n);}
