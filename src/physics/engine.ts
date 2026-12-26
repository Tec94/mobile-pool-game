'worklet'; // every function here also runs on the AI's worklet runtime (src/ai/think.ts): define a function before its callers,
// and give no parameter a default that names anything of this file (cue=CUE): on that runtime such a name exists only inside the body
// Pool physics engine. This file is the source. The lab page (physics/pool-physics-lab.html in the project files, the
// <script id="engine"> block) is a copy with the types stripped: change this file first, then copy it there. Pure TS: no React, no DOM.
// Exact maths. Math.sin/cos/tan/atan2/asin/acos/exp/pow/hypot and ** may round differently on each JS engine (and on
// each version of one), and one different last bit changes where a ball stops. Only + - * / and Math.sqrt round the same
// everywhere, so the engine and the rules use these and nothing else: src/physics/exact.test.mjs fails on a banned call.
// Good to about 1e-15, which is all a shot needs; what matters is that every device gets the same bits.
// shortcut: angles are reduced with a two-part pi/2, exact enough below about 1e5 rad; a shot angle is a few turns at most.
const ksin=(x:number)=>{const z=x*x;return x+x*z*(-1.66666666666666324348e-01+z*(8.33333333332248946124e-03+z*(-1.98412698298579493134e-04+z*(2.75573137070700676789e-06+z*(-2.50507602534068634195e-08+z*1.58969099521155010221e-10)))));};
const kcos=(x:number)=>{const z=x*x;return 1-z/2+z*z*(4.16666666666666019037e-02+z*(-1.38888888888741095749e-03+z*(2.48015872894767294178e-05+z*(-2.75573143513906633035e-07+z*(2.08757232129817482790e-09+z*-1.13596475577881948265e-11)))));};
const quad=(x:number,q:number)=>{const k=Math.round(x/1.5707963267948966),r=x-k*1.57079632673412561417-k*6.07710050650619224932e-11,m=((k+q)%4+4)%4;return m===0?ksin(r):m===1?kcos(r):m===2?-ksin(r):-kcos(r);};
export const sin=(x:number)=>quad(x,0),cos=(x:number)=>quad(x,1),tan=(x:number)=>sin(x)/cos(x);
const katan=(x:number)=>{let t=x/(1+Math.sqrt(1+x*x));t=t/(1+Math.sqrt(1+t*t));const z=t*t;let s=0;for(let n=25;n>=1;n-=2)s=1/n-z*s;return 4*t*s;}; // 0 <= x <= 1: halve the angle twice, then the series
export const atan2=(y:number,x:number)=>{const ax=Math.abs(x),ay=Math.abs(y);if(!ax&&!ay)return 0;const a=ay<=ax?katan(ay/ax):Math.PI/2-katan(ax/ay),b=x<0?Math.PI-a:a;return y<0||1/y<0?-b:b;};
export const acos=(x:number)=>atan2(Math.sqrt((1-x)*(1+x)),x),asin=(x:number)=>atan2(x,Math.sqrt((1-x)*(1+x)));
export const exp=(x:number)=>{const k=Math.round(x/0.6931471805599453),r=x-k*6.93147180369123816490e-01-k*1.90821492927058770002e-10;let s=1,p=1;for(let n=13;n>=1;n--)s=1+r*s/n;for(let i=k;i>0;i--)p*=2;for(let i=k;i<0;i++)p/=2;return s*p;};
export type Game=8|9;
export interface Ball{x:number;y:number;vx:number;vy:number;wx:number;wy:number;wz:number;on:boolean;z?:number;vz?:number;dead?:boolean;glide?:number}
// The flags of a cue's trick ride on the cue ball: the strike sets them, and the first hit ends them.
// dead = it stops dead at its first hit when that hit is straight (the Plumb); glide = the cloth's sliding friction on it is times this until its first hit or a cushion (the Gyro), 0 or none = 1
export interface Shot{ang:number;speed:number;a:number;b:number;elev?:number}
export interface Cue{maxSpeed:number;breakSpeed:number;squirt:number;tipLimit:number;maxElev:number;minElev?:number;massRatio?:number;curl?:number;dead?:boolean;glide?:number;lift?:number} // curl = how much more a raised cue curves the ball (the Coil), 1 when left out; dead = the Plumb's stop (Ball.dead); glide = the Gyro's wheel (Ball.glide), for a level cue with the tip at or below centre; lift = how much more a soft jump shot rebounds off the slate (the Fallen Star): this at 40% of maxSpeed or less, falling in a straight line to 1 at full speed
export const RAISED=4*Math.PI/180-1e-9; // a cue at 4 degrees or more is raised: below it the tip control snaps flat
export const STRAIGHT=3*Math.PI/180; // a hit with a cut of 3 degrees or less is straight (the Plumb)
export interface Ev{t:'bb'|'rail'|'pocket'|'off'|'land';a:number;b?:number;x:number;y:number;cut?:number;thr?:number;air?:boolean;turn?:number} // turn = how far a cushion turned the ball's direction, radians (rail)
type Vec3=[number,number,number];
interface Contact{i:number;j:number;nx:number;ny:number;nz:number;tb:number;cut:number;jn:number;goal:number;f:Vec3|null}
// Pool physics. SI units, y-up right-handed coordinates, z points up out of the table.
// Ball state: position (x,y), velocity (vx,vy), angular velocity (wx,wy,wz).
export const P={R:0.028575,L:2.2352,W:1.1176,g:9.81,
  mus:0.2,    // ball-cloth sliding friction
  mur:0.008,  // rolling resistance: new tournament cloth, table speed 125 (a lag takes 7.4 s per length)
  musp:0.0117,// spin-in-place friction: side spin dies at 10 rad/s^2 (measured range 5 to 15)
  eb:0.95,    // ball-ball restitution
  ec:0.875,   // cushion restitution: a rolling ball square into a rail leaves at 0.82 of its speed, and at half once it rolls again.
              // With the cloth this gives Bob Jewett's speeds for 1 to 5 table lengths on a 9 ft table (test 27)
  muc:0.36,   // ball-cushion friction: how far side spin moves the rebound. 0.36 gives Dr. Dave's rule that 1/3, 2/3 and
              // full side spin move a kick straight across the table 1, 2 and 3 diamonds (test 27)
  nose:0.27,  // cushion nose height: sin of contact angle (nose at 63.5% of ball diameter)
  et:0.5,     // ball-slate restitution: a ball landing from a hop keeps half its vertical speed
  lift:0.6,   // rebound of the cue strike itself at jump angles (feel knob: jump height and reach; 0.6 clears a ball from about 65% power)
  hopMin:0.25,// m/s: the cloth absorbs this much rebound (as energy): up = sqrt((e*vn)^2 - hopMin^2), slower stays down
  grip:0.15,  // share of cloth friction that bites during the cue strike itself (feel knob: lower = a masse runs out further before it hooks)
  railH:0.04, // a ball whose centre has risen this far clears the cushion and leaves the table
  h:0.001};   // fixed timestep, s
// Stick stats hook: these are the numbers a cue would change.
// maxSpeed is a real power shot (Dr. Dave: 3.2 to 4.5 m/s), so normal play uses the whole power slider; breakSpeed is the
// cap for the opening shot only (real 11 to 13). massRatio = ball mass / cue mass (6 oz ball, 19 oz cue).
// squirt = radians the cue ball leaves off the aim line per ball radius of side offset, away from the offset. Measured
// at the miscue limit (Dr. Dave): 2.5 degrees for a standard shaft (0.087, the default), 1.8 for a low-deflection one (0.063).
// minElev = the flattest the cue can be, radians. A real cue is never level, because the butt must clear the rail: 3 degrees
// (the butt 3 in higher than the tip; Dr. Dave: one degree per inch). This is what makes a side spin shot swerve: a full
// side spin shot bends 1.5 degrees back toward the aim line, early when slow and late when fast. The cue ball leaves the
// cloth only above 8 m/s, so on a firm break it hops on its way to the rack, as on a real table.
export const CUE: Cue={maxSpeed:4.5,breakSpeed:12,squirt:0.087,tipLimit:0.5,maxElev:1.4,minElev:0.052,massRatio:0.316};
// sqrt is exactly rounded on every JS engine and Math.hypot is not (and is slow), so the engine uses this.
export const hyp=(x:number,y:number,z=0)=>Math.sqrt(x*x+y*y+z*z);

// Cushion noses as line segments (with pocket jaws), built for one quadrant and mirrored.
// The table is an 8 ft one (88 x 44 in between the cushion noses, P.L x P.W); setTable(2.54,1.27) gives the 9 ft tournament
// table (100 x 50 in), which the calibration checks use because real-table figures are quoted for it.
// Pocket geometry is the WPA table spec (wpapool.com, Recommended Equipment Specifications, section 9), all measured
// from the cushion nose line, which is the edge of the playing field, and the same for every table size:
//  corner: mouth 4.5 to 4.625 in between the nose points (ours 4.57), facings cut at 142 deg, shelf 1 to 2.25 in (ours 1.6)
//  side:   mouth 5 to 5.125 in (ours 5.12), facings cut at 104 deg, shelf 0 to 0.375 in (ours 0.2)
// Shelf = middle of the mouth line to where the slate drops away, so every hole sits outside the playing field, in the rail.
// A cushion segment is [x0,y0,x1,y1, unit normal x,y, 1/length^2]; a hole is [x,y,radius].
export const SEGS:number[][]=[],HOLES:number[][]=[];
export const POCKET={cc:0.082,sc:0.065,deep:0.05,ca:38*Math.PI/180,sa:14*Math.PI/180,r:0.06,cornerOut:0.03,sideOut:0.065};
export function setTable(l?:number,w?:number){
 const L=l??P.L,W=w??P.W;
 const {cc,sc,deep,ca,sa,r,cornerOut,sideOut}=POCKET,cj=deep/tan(ca),sj=deep*tan(sa);
 P.L=L;P.W=W;SEGS.length=HOLES.length=0;
 for(const [fx,fy] of [[0,0],[1,0],[0,1],[1,1]]){
  const X=(x:number)=>fx?L-x:x,Y=(y:number)=>fy?W-y:y;
  for(const [a,b,c,d] of [[cc,0,L/2-sc,0],[0,cc,0,W/2],[cc,0,cc-cj,-deep],[0,cc,-deep,cc-cj],[L/2-sc,0,L/2-sc+sj,-deep]])
   {const s=[X(a),Y(b),X(c),Y(d)],ex=s[2]-s[0],ey=s[3]-s[1],l2=ex*ex+ey*ey,l=Math.sqrt(l2);SEGS.push([...s,-ey/l,ex/l,1/l2]);}
  HOLES.push([X(-cornerOut),Y(-cornerOut),r]);
 }
 HOLES.push([L/2,-sideOut,r],[L/2,W+sideOut,r]);}
setTable();

// Rack spots [id,x,y] for 8-ball or 9-ball: apex on the foot spot, g between neighbours' centres.
// 9-ball is the diamond with the 1 at the apex and the 9 in the middle, and it is the 9 that sits on the foot spot
// (WPA 5.2, 2026-10-21).
// A real rack is never perfect: each ball sits up to `play` off its spot along x and along y, by a fixed pattern, the same
// in every rack, with no random numbers (of 24 patterns measured, this one gives the median break). A square hit then
// no longer gives a mirror-image break. The two back corner balls still take most of the speed, as in the perfect rack.
// play = 0 gives the perfect rack. At a third of the gap between neighbours (the default: 0.1 mm) no two balls can overlap.
const RACKS:Record<Game,number[][]>={8:[[1],[9,2],[10,8,3],[11,7,14,4],[5,13,15,6,12]],9:[[1],[2,3],[4,9,5],[6,7],[8]]};
// seed = a match's rack (the app draws one for every rack; the engine draws no random numbers): the pattern comes from
// the seed in place of the fixed one, and the whole rack sits up to SLIDE toward the foot rail, one more draw after the
// offsets. Offsets alone leave the break the same lottery ticket every rack: what a break pots depends on where inside
// a 1 ms step the cue ball reaches the rack, and 14 mm is one step of cue-ball travel at the fastest break. Before the
// seed the default 9-ball break at Power 6 potted the 9 every rack. No seed = the fixed rack (lessons, scenarios, benches).
export const SLIDE=0.014;
export function rack(game:Game,gap?:number,loose?:number,seed?:number){
  const g=gap??2*P.R+3e-4,play=loose??(g-2*P.R)/3;
  const out:[number,number,number][]=[];let s=seed===undefined?2:seed|0;
  const next=()=>(s=Math.imul(s,1664525)+1013904223|0)/2147483648; // -1 to 1, in whole-number arithmetic so every device agrees
  const off=()=>next()*play;
  RACKS[game].forEach((r,i)=>r.forEach((id,k)=>out.push([id,0.75*P.L+(i-(game===9?2:0))*g*(Math.sqrt(3)/2)+off(),P.W/2+(k-(r.length-1)/2)*g+off()])));
  if(seed!==undefined){const d=(next()+1)/2*SLIDE;for(const b of out)b[1]+=d;}
  return out;
}
// Where the cue ball starts for the break: the head spot, centre of the head string (Jack's call 2026-11-16).
// Measured on this table (1,500 breaks a spot, power 75 to 100%, aim within half a degree of the head ball): a break from
// here pots a ball with no foul on 27% of 8-ball breaks and 48% of 9-ball breaks; from 11 cm off the side cushion, 35% and 62%.
export const breakSpot=():[number,number]=>[P.L/4,P.W/2];

// A ball meets the slate at downward speed -vz: it rebounds at e times that, and cloth friction acts on the slipping
// contact point for the length of the impact (impulse mu * normal impulse, capped at the no-slip value).
function bounce(b:Ball,e:number,mu:number){
  // The cloth soaks up a fixed amount of energy, so the hop grows smoothly from zero at e*vn = hopMin (no cliff
  // where one notch of power suddenly adds a 50 ms flight).
  const R=P.R,vn=-(b.vz??0),u2=e*e*vn*vn-P.hopMin*P.hopMin,up=u2>0?Math.sqrt(u2):0;
  const ux=b.vx-R*b.wy,uy=b.vy+R*b.wx,us=hyp(ux,uy);
  if(us>1e-9){const k=Math.min(mu*(vn+up),us/3.5),cx=ux/us*k,cy=uy/us*k;b.vx-=cx;b.vy-=cy;b.wx-=2.5/R*cy;b.wy+=2.5/R*cx;}
  b.z=0;b.vz=up;
}
// Cue strike. s={ang,speed,a,b}: a = tip offset right, b = tip offset up, in ball radii.
// elev = cue elevation in radians, never flatter than cue.minElev. The cue's impulse runs down its own axis, so with elevation:
//  - forward speed is speed*cos(elev) and the ball is driven into the slate at speed*sin(elev), which bounces it up (jump);
//  - side offset a spins the ball about an axis tilted forward by elev, i.e. partly about its line of travel (masse).
// Spin = 2.5*speed/R * (a*(r x d) + b*(u x d)) for cue axis d, tip-right r, tip-up u. Maths: https://claude.ai/artifact/TVh3RwdDyQP2htw8iHVYFd
export function strike(b:Ball,s:Shot,stick?:Cue){
  const cue=stick??CUE;
  const el=Math.max(s.elev||0,cue.minElev||0),ce=cos(el),se=sin(el);
  // shot.speed is the ball speed of a centre hit. Off centre, part of the stroke goes into spin, so the ball leaves
  // slower: v = v0 (1+m)/(1+m+2.5 off^2), the standard tip-ball impact result (32% slower at the miscue limit).
  const mr=cue.massRatio??0.316,v=s.speed*(1+mr)/(1+mr+2.5*(s.a*s.a+s.b*s.b));
  const ang=s.ang+s.a*cue.squirt,dx=cos(ang),dy=sin(ang),k=2.5*v/P.R;
  const cu=el>=RAISED?cue.curl??1:1; // the spin about the line of travel, which curves the ball
  b.vx=v*dx*ce;b.vy=v*dy*ce;b.wx=-k*s.b*dy+cu*k*s.a*se*dx;b.wy=k*s.b*dx+cu*k*s.a*se*dy;b.wz=k*s.a*ce;
  b.z=0;b.vz=0;
  if(cue.dead||b.dead)b.dead=!!cue.dead; // a trick's flag rides on the cue ball and every strike sets it again, so no look-ahead inherits it
  const gl=cue.glide&&s.b<=0&&el<RAISED?cue.glide:0;if(gl||b.glide)b.glide=gl;
  // Past 45 degrees the ball is increasingly trapped between tip and slate, so the rebound fades: lift*g/(1+g^4)^(1/4)
  // with g = 16cos^8(elev), a smooth version of min(1,g). 30 degrees gives a long low hop, about 42 the highest, and
  // from 60 up the ball stays on the cloth at any power (masse).
  if(se>0){b.vz=-v*se;const c2=ce*ce,c4=c2*c2,g=16*c4*c4,g2=g*g,lf=cue.lift?1+(cue.lift-1)*Math.min(1,Math.max(0,(1-s.speed/cue.maxSpeed)/0.6)):1;bounce(b,lf*P.lift*g/Math.sqrt(Math.sqrt(1+g2*g2)),P.mus*P.grip);}
}

const cutOf=(a:Ball,nx:number,ny:number)=>acos(Math.max(-1,Math.min(1,(a.vx*nx+a.vy*ny)/(hyp(a.vx,a.vy)||1))));

// Friction at a ball-ball contact with normal (nx,ny) from a to b and normal impulse jn: gives cut throw,
// spin throw and spin transfer. Returns the impulse without applying it.
function rub(a:Ball,b:Ball,nx:number,ny:number,jn:number):Vec3|null{
  const R=P.R,Wx=a.wx+b.wx,Wy=a.wy+b.wy,Wz=a.wz+b.wz;
  let rx=a.vx-b.vx-R*Wz*ny,ry=a.vy-b.vy+R*Wz*nx;const rz=R*(Wx*ny-Wy*nx);
  const rn=rx*nx+ry*ny;rx-=rn*nx;ry-=rn*ny;
  const vt=hyp(rx,ry,rz);if(vt<=1e-9)return null;
  // Friction falls with surface speed (Alciatore's fit); capped at the no-slip impulse.
  const mu=0.009951+0.108*exp(-1.088*vt),jt=Math.min(mu*jn,vt/7);
  return [rx/vt*jt,ry/vt*jt,rz/vt*jt];
}
// Apply a contact: friction impulse f, and the normal impulse jn unless the cluster solver already applied it.
function land(a:Ball,b:Ball,ev:Ev[]|undefined,i:number,j:number,nx:number,ny:number,jn:number,cut:number,f:Vec3|null){
  if(f){const k=-2.5/P.R,tx=f[0],ty=f[1],tz=f[2];
    a.vx-=tx;a.vy-=ty;b.vx+=tx;b.vy+=ty;
    const cx=k*ny*tz,cy=-k*nx*tz,cz=k*(nx*ty-ny*tx);
    a.wx+=cx;a.wy+=cy;a.wz+=cz;b.wx+=cx;b.wy+=cy;b.wz+=cz;}
  a.vx-=jn*nx;a.vy-=jn*ny;b.vx+=jn*nx;b.vy+=jn*ny;
  if(a.glide)a.glide=0;
  if(a.dead){a.dead=false;if(cut<=STRAIGHT)a.vx=a.vy=a.wx=a.wy=a.wz=0;} // the Plumb: the speed and all the spin go. Only the cue ball carries the flag, and it is the first ball of its pair
  // cut and thr describe a moving ball a hitting a resting ball b (the cue ball's first hit); thr is b's departure
  // from the line of centres.
  if(ev)ev.push({t:'bb',a:i,b:j,x:a.x,y:a.y,cut,thr:atan2(nx*b.vy-ny*b.vx,nx*b.vx+ny*b.vy)});
}
// Ball-ball impact for a lone pair.
function collide(a:Ball,b:Ball,ev:Ev[]|undefined,i:number,j:number,nx:number,ny:number){
  const jn=(1+P.eb)/2*((a.vx-b.vx)*nx+(a.vy-b.vy)*ny);
  land(a,b,ev,i,j,nx,ny,jn,cutOf(a,nx,ny),rub(a,b,nx,ny,jn));
}

// Cushion impact. The nose touches the ball above centre, so the rail grips spin as well as speed.
// The impulse is applied in small slices so the slip direction can change during the hit
// (that is what lets reverse english bite and running english release). (ax,ay) points into the cushion.
function cushion(b:Ball,ax:number,ay:number){
  const R=P.R,sn=P.nose,cs=Math.sqrt(1-sn*sn),bx=-ay,by=ax,N=40;
  let vx=b.vx*ax+b.vy*ay,vy=b.vx*bx+b.vy*by,wx=b.wx*ax+b.wy*ay,wy=b.wx*bx+b.wy*by;
  const dp=(1+P.ec)*vx*cs/N;
  for(let i=0;i<N;i++){
    vx-=dp*cs;
    const sy=vy+R*(b.wz*cs-wx*sn),s2=-vx*sn-R*wy,s=hyp(sy,s2);
    if(s<1e-9)continue;
    const j=Math.min(P.muc*dp,s/3.5),jy=-j*sy/s,j2=-j*s2/s;
    vx-=j2*sn;vy+=jy;wx-=2.5/R*jy*sn;wy-=2.5/R*j2;b.wz+=2.5/R*jy*cs;
  }
  b.vx=vx*ax+vy*bx;b.vy=vx*ay+vy*by;b.wx=wx*ax+wy*bx;b.wy=wx*ay+wy*by;
}

// A contact where one ball is in the air: a frictionless bounce along the 3D line of centres. A ball sitting on
// the slate cannot be driven down into it.
function air(a:Ball,b:Ball,c:Contact,ev?:Ev[]){
  const {nx,ny,nz,tb}=c,o=[a.vx,a.vy,a.vz||0,b.vx,b.vy,b.vz||0],jn=(1+P.eb)/2*((a.vx-b.vx)*nx+(a.vy-b.vy)*ny+((a.vz||0)-(b.vz||0))*nz),hn=hyp(nx,ny)||1,cut=cutOf(a,nx/hn,ny/hn);
  a.vx-=jn*nx;a.vy-=jn*ny;a.vz=(a.vz||0)-jn*nz;b.vx+=jn*nx;b.vy+=jn*ny;b.vz=(b.vz||0)+jn*nz;
  for(const q of [a,b])if(!((q.z??0)>0)&&(q.vz??0)<0)q.vz=0;
  if(a.dead)a.dead=false; // a hit in the air is the first hit, and no stop
  if(a.glide)a.glide=0;
  if(!nx&&!ny)a.vx+=1e-3; // dead centre on top of a ball is a balance point that never settles: tip it off, always the same way
  // Put both balls where they would be had the bounce happened at the instant of contact (as the ground path does);
  // without this a ball coming down on top of another sinks into it and can come to rest overlapping.
  a.x+=(a.vx-o[0])*tb;a.y+=(a.vy-o[1])*tb;if((a.z??0)>0)a.z!+=(a.vz!-o[2])*tb;
  b.x+=(b.vx-o[3])*tb;b.y+=(b.vy-o[4])*tb;if((b.z??0)>0)b.z!+=(b.vz!-o[5])*tb;
  if(ev)ev.push({t:'bb',a:c.i,b:c.j,x:a.x,y:a.y,cut,thr:0,air:true});
}
// How long ago a point crossed into a sphere of radius r about the origin, given where it is now (q) and its velocity
// (v), or -1 if it did not cross within the last win seconds. The whole of the last step is swept, not only its end, so
// a thin hit that starts and ends between two steps is still found and the result does not depend on where the steps fall.
function since(qx:number,qy:number,qz:number,vx:number,vy:number,vz:number,r:number,win:number){
  const qv=qx*vx+qy*vy+qz*vz,c=qx*qx+qy*qy+qz*qz-r*r;if(c>=0&&qv<=0)return -1; // outside and not on its way out: it was never in
  const v2=vx*vx+vy*vy+vz*vz,d=qv*qv-v2*c;if(!(d>0))return -1;
  const t=(qv+Math.sqrt(d))/v2;
  return qv<0?Math.min(win,t):t<=win?t:-1; // still going in: a contact however long ago it crossed. On its way out: only if it crossed in this step
}
// One ball pair: if the balls met during the step, record the contact (normal and time since contact).
function touch(B:Ball[],i:number,j:number,C:Contact[]|null):Contact[]|null{
  const a=B[i],b=B[j],R=P.R,dx=b.x-a.x,dy=b.y-a.y,dz=(b.z||0)-(a.z||0);
  const wx=b.vx-a.vx,wy=b.vy-a.vy,wv=(b.vz||0)-(a.vz||0),tb=since(dx,dy,dz,wx,wy,wv,2*R,P.h);if(tb<0)return C;
  const px=dx-wx*tb,py=dy-wy*tb,pz=dz-wv*tb,d=hyp(px,py,pz);
  (C||(C=[])).push({i,j,nx:px/d,ny:py/d,nz:pz/d,tb,cut:0,jn:0,goal:0,f:null});return C;
}

// What a Workshop table has on its cloth, as plain numbers, made once by lay() (src/workshop/level.ts) and never changed: the aim guide's
// runtime gets it inside the ask. A wall is a cushion segment (SEGS), a row for each direction, with an eighth number: 0 stops a
// ball from both sides, 1 or -1 only a ball on that side of it (a gate). A post is [x, y, radius, the speed it adds on the way out (a bumper)].
export interface Pieces{walls:number[][];posts:number[][]}
// How far a point is from the nearest piece.
function near(x:number,y:number,{walls,posts}:Pieces):number{let d=1e9;
  for(let i=0;i<walls.length;i+=2){const s=walls[i],ex=s[2]-s[0],ey=s[3]-s[1],qx=x-s[0],qy=y-s[1],t=(qx*ex+qy*ey)*s[6],u=t<0?0:t>1?1:t,dx=qx-ex*u,dy=qy-ey*u,e=Math.sqrt(dx*dx+dy*dy);if(e<d)d=e;}
  for(let i=0;i<posts.length;i++){const p=posts[i],dx=x-p[0],dy=y-p[1],e=Math.sqrt(dx*dx+dy*dy)-p[2];if(e<d)d=e;}
  return d;
}

// Advance every ball by one timestep. Returns true while anything is still travelling.
export function step(B:Ball[],ev?:Ev[],pc?:Pieces):boolean{
  const {R,L,W,h,g}=P,n=B.length;let moving=false;
  for(let i=0;i<n;i++){const b=B[i];
    if(!b.on||!(b.vx||b.vy||b.wx||b.wy||b.wz||b.vz))continue;
    if((b.z??0)>0||(b.vz??0)>0){ // in the air: gravity only, spin is kept until the ball lands
      b.x+=b.vx*h;b.y+=b.vy*h;b.vz=(b.vz??0)-g*h;b.z=(b.z||0)+b.vz*h;moving=true;
      if(b.z<=0){ // it touched down t seconds before the end of the step: bounce at that instant, then fly on for the rest of the step
        const t=b.vz<0?b.z/b.vz:0,ox=b.vx,oy=b.vy;
        b.vz+=g*t;bounce(b,P.et,P.mus);
        b.x+=(b.vx-ox)*t;b.y+=(b.vy-oy)*t;
        if(b.vz>g*t){b.vz-=g*t;b.z=b.vz*t;}else b.vz=0; // a hop that is over before the step ends stays down
        if(ev)ev.push({t:'land',a:i,x:b.x-b.vx*t,y:b.y-b.vy*t});}
      continue;
    }
    const ox=b.vx,oy=b.vy,ux=ox-R*b.wy,uy=oy+R*b.wx,us=Math.sqrt(ux*ux+uy*uy);
    if(us>1e-9){ // sliding: friction opposes the slip of the contact point
      const k=Math.min(P.mus*(b.glide||1)*g*h,us/3.5),cx=ux/us*k,cy=uy/us*k;
      b.vx-=cx;b.vy-=cy;b.wx-=2.5/R*cy;b.wy+=2.5/R*cx;moving=true;
    }else{ // rolling
      const sp=Math.sqrt(ox*ox+oy*oy),dec=P.mur*g*h;
      if(sp<=dec)b.vx=b.vy=0;else{const f=(sp-dec)/sp;b.vx*=f;b.vy*=f;moving=true;}
      b.wx=-b.vy/R;b.wy=b.vx/R;
    }
    const dz=2.5*P.musp*g/R*h;b.wz=Math.abs(b.wz)<=dz?0:b.wz-Math.sign(b.wz)*dz;
    b.x+=(ox+b.vx)/2*h;b.y+=(oy+b.vy)/2*h;
  }
  // Ball-ball. Every contact in the step is found first, at the instant of contact so the normal (and the cut
  // angle) is exact. Only pairs with a moving ball are scanned.
  let C:Contact[]|null=null,vm=0;const mv:number[]=[];
  for(let i=0;i<n;i++){const b=B[i];if(b.on&&(b.vx||b.vy||b.vz)){mv.push(i);const q=b.vx*b.vx+b.vy*b.vy+(b.vz||0)*(b.vz||0);if(q>vm)vm=q;}}
  const far=2*R+2*Math.sqrt(vm)*h,far2=far*far; // the furthest apart two balls can be at the end of a step in which they touched
  if(mv.length)for(let i=0;i<n;i++){const a=B[i];if(!a.on)continue;
    const x=a.x,y=a.y,z=a.z||0,all=!!(a.vx||a.vy||a.vz);
    for(let q=all?i+1:0,m=all?n:mv.length;q<m;q++){const j=all?q:mv[q];if(j<=i)continue;
      const b=B[j],dx=b.x-x,dy=b.y-y,dz=(b.z||0)-z;if(dx*dx+dy*dy+dz*dz<far2&&b.on)C=touch(B,i,j,C);}} // 3D, so a high ball passes over
  let T:number[]|null=null; // T[k] = how long ago ball k hit another ball in this step: its velocity now holds only that far back
  if(C){
    const hit=T=[] as number[];
    C=C.filter(c=>{if(!c.nz)return true;air(B[c.i],B[c.j],c,ev);hit[c.i]=hit[c.j]=c.tb;return false;});
    const deg:number[]=[],v0:number[][]=[];
    for(const c of C)for(const k of [c.i,c.j]){deg[k]=(deg[k]||0)+1;const s=v0[k]||(v0[k]=[B[k].vx,B[k].vy,0]);if(c.tb>s[2])s[2]=c.tb;}
    // A ball touching two or more others at once (the rack, a cluster) is solved together, so the outcome
    // does not depend on the order of the balls: Gauss-Seidel on the normal impulses, swept both ways.
    const M=C.filter(c=>deg[c.i]>1||deg[c.j]>1);
    for(const c of M){const a=B[c.i],b=B[c.j];c.cut=cutOf(a,c.nx,c.ny);c.jn=0;
      c.goal=-P.eb*Math.max(0,(a.vx-b.vx)*c.nx+(a.vy-b.vy)*c.ny);}
    for(let it=0,err=1;it<200&&err>1e-13;it++){err=0;
      for(let q=0;q<M.length;q++){const c=M[it&1?M.length-1-q:q],a=B[c.i],b=B[c.j];
        const j1=Math.max(0,c.jn+((a.vx-b.vx)*c.nx+(a.vy-b.vy)*c.ny-c.goal)/2),dj=j1-c.jn;c.jn=j1;
        a.vx-=dj*c.nx;a.vy-=dj*c.ny;b.vx+=dj*c.nx;b.vy+=dj*c.ny;if(dj>err)err=dj;else if(-dj>err)err=-dj;}}
    // Friction for the whole cluster is worked out from one snapshot and then applied, again so order does not matter.
    for(const c of M)c.f=c.jn>0?rub(B[c.i],B[c.j],c.nx,c.ny,c.jn):null;
    for(const c of C){const a=B[c.i],b=B[c.j];
      if(!(deg[c.i]>1||deg[c.j]>1))collide(a,b,ev,c.i,c.j,c.nx,c.ny);
      else if(c.jn>0)land(a,b,ev,c.i,c.j,c.nx,c.ny,0,c.cut,c.f);}
    for(const k in v0){const b=B[k],s=v0[k];b.x+=(b.vx-s[0])*s[2];b.y+=(b.vy-s[1])*s[2];hit[k]=s[2];}
  }
  // Rails, pocket points and pockets. The path of the ball over the step is swept, and what it met first is handled
  // first, at the instant it met it, so a clip of a pocket point does not depend on where the steps fall.
  const walls=pc?pc.walls:[],posts=pc?pc.posts:[],Q=SEGS.length+walls.length;
  const Rc=R*Math.sqrt(1-P.nose*P.nose); // the nose touches the ball above its centre, so the centre comes closer to the nose line than one radius: 0.963 R
  for(let i=0;i<n;i++){const b=B[i];if(!b.on||!(b.vx||b.vy))continue;
    const m=R+(Math.abs(b.vx)+Math.abs(b.vy))*h;const inner=b.x>m&&b.x<L-m&&b.y>m&&b.y<W-m;if(inner&&!walls.length&&!posts.length)continue;
    if((b.z??0)>P.railH){ // above the cushion: no rail or pocket can stop it, and once past the nose line it has left the table
      if(b.x<0||b.x>L||b.y<0||b.y>W){b.on=false;b.vx=b.vy=b.wx=b.wy=b.wz=b.z=b.vz=0;if(ev)ev.push({t:'off',a:i,x:b.x,y:b.y});}
      continue;}
    let pot=b.x<-0.012||b.x>L+0.012||b.y<-0.012||b.y>W+0.012;
    for(let win=T?T[i]??h:h,pass=0;!pot&&pass<4;pass++){ // a pass for each cushion the ball can meet in one step (the two jaws of a pocket)
      let tb=-1,nx=0,ny=0,kick=0;
      for(let q=0;q<HOLES.length;q++){const H=HOLES[q],hx=b.x-H[0],hy=b.y-H[1],in2=H[2]+m;if(hx*hx+hy*hy>=in2*in2)continue; // out of reach
        let t=since(hx,hy,0,b.vx,b.vy,0,H[2],win);
        if(t<0&&hx*hx+hy*hy<H[2]*H[2])t=win; // over the hole and on its way out after a hit in this step: it still drops
        if(t>tb){tb=t;pot=true;}}
      for(let q=inner?SEGS.length:0;q<Q;q++){const s=q<SEGS.length?SEGS[q]:walls[q-SEGS.length]; // the cushions, then the walls
        const qx=b.x-s[0],qy=b.y-s[1],sd=qx*s[4]+qy*s[5],sg=sd<0?-1:1,a=sg*sd;if(a>=m)continue; // too far from its line to have met it
        const vn=sg*(b.vx*s[4]+b.vy*s[5]);
        if(a<Rc&&vn<0&&(!s[7]||s[7]===sg)){ // the face: the ball is into it and still going in. It counts if the ball came in between the two ends
          const t=Math.min(win,(Rc-a)/-vn),u=((qx-b.vx*t)*(s[2]-s[0])+(qy-b.vy*t)*(s[3]-s[1]))*s[6];
          if(t>tb&&u>=-1e-9&&u<=1+1e-9){tb=t;nx=sg*s[4];ny=sg*s[5];pot=false;}}
        // the point at the start of the segment: every pocket point starts a jaw, and the far end of a jaw is inside the hole
        if(qx*qx+qy*qy>=4*m*m)continue; // out of reach
        const t=since(qx,qy,0,b.vx,b.vy,0,Rc,win);
        if(t>tb){const px=qx-b.vx*t,py=qy-b.vy*t,d=hyp(px,py);if(d>0){tb=t;nx=px/d;ny=py/d;pot=false;}}
      }
      for(let q=0;q<posts.length;q++){const p=posts[q],qx=b.x-p[0],qy=b.y-p[1],rr=Rc+p[2];if(qx*qx+qy*qy>=(rr+m)*(rr+m))continue;
        const t=since(qx,qy,0,b.vx,b.vy,0,rr,win);
        if(t>tb){const px=qx-b.vx*t,py=qy-b.vy*t,d=hyp(px,py);if(d>0){tb=t;nx=px/d;ny=py/d;pot=false;kick=p[3];}}}
      if(tb<0||pot)break;
      b.x-=b.vx*tb;b.y-=b.vy*tb;
      const ux=b.vx,uy=b.vy;
      cushion(b,-nx,-ny);if(b.glide)b.glide=0;if(kick){b.vx+=nx*kick;b.vy+=ny*kick;}
      if(ev)ev.push({t:'rail',a:i,x:b.x,y:b.y,turn:Math.abs(atan2(ux*b.vy-uy*b.vx,ux*b.vx+uy*b.vy))});
      b.x+=b.vx*tb;b.y+=b.vy*tb;win=tb;
    }
    if(pot){b.on=false;b.vx=b.vy=b.wx=b.wy=b.wz=b.z=b.vz=0;if(ev)ev.push({t:'pocket',a:i,x:b.x,y:b.y});}
  }
  if(!moving)for(const b of B)b.wz=0; // sidespin left on a ball at rest must not leak into the next shot
  return moving;
}

// --- Looking ahead -------------------------------------------------------------------------------------------------
// predict, simulate and the AI's rollouts (src/ai/aim.ts) run thousands of steps in which no ball comes near anything.
// quiet() finds how many such steps are next, and coast() runs them with the friction alone: the same numbers as step(),
// bit for bit (ahead.test.mjs), without looking for contacts that cannot be there. The game itself plays step().
// How far a ball among the jaws can go, whatever its direction, before it can touch a cushion or a pocket point, or drop.
function room(b:Ball):number{
  const {x,y}=b,Rc=P.R*Math.sqrt(1-P.nose*P.nose);let d=Math.min(x,P.L-x,y,P.W-y)+0.012;
  for(let i=0;i<HOLES.length;i++){const H=HOLES[i],hx=x-H[0],hy=y-H[1],e=Math.sqrt(hx*hx+hy*hy)-H[2];if(e<d)d=e;}
  for(let i=0;i<SEGS.length;i++){const s=SEGS[i],ex=s[2]-s[0],ey=s[3]-s[1],qx=x-s[0],qy=y-s[1],t=(qx*ex+qy*ey)*s[6],u=t<0?0:t>1?1:t,dx=qx-ex*u,dy=qy-ey*u,e=Math.sqrt(dx*dx+dy*dy)-Rc;if(e<d)d=e;}
  return d-1e-9;
}
// Friction only draws a ball's velocity v and its rolling velocity r = (R wy, -R wx) together, so in any direction n the ball
// never goes faster than the larger of v.n and r.n. No contact, then, for as long as that cannot close the gap to a cushion
// or to another ball, along the line between them now. 0 = the next step needs step().
export function quiet(B:Ball[],pc?:Pieces):number{
  const {R,L,W,h}=P,n=B.length,Rc=R*Math.sqrt(1-P.nose*P.nose)+1e-9,D=2*R+1e-9;let k=1e9;
  for(let i=0;i<n;i++){const b=B[i];if(!b.on)continue;
    if(b.z||b.vz)return 0;
    const {x,y,vx,vy}=b,rx=R*b.wy,ry=-R*b.wx;if(!(vx||vy||rx||ry))continue;
    const x1=vx>rx?vx:rx,x0=vx<rx?vx:rx,y1=vy>ry?vy:ry,y0=vy<ry?vy:ry; // its fastest to each side
    // Inside the nose lines by Rc nothing of a pocket is in reach (a corner hole ends 22 mm in), only the noses. -1 here and below: step() sweeps back over the step it has just made.
    let c=1e9,t=0;
    if(x<Rc||L-x<Rc||y<Rc||W-y<Rc)c=room(b)/(Math.sqrt(Math.max(vx*vx+vy*vy,rx*rx+ry*ry))*h)-1;
    else{
    if(x1>0&&(t=(L-x-Rc)/(x1*h)-1)<c)c=t;if(x0<0&&(t=(Rc-x)/(x0*h)-1)<c)c=t;
    if(y1>0&&(t=(W-y-Rc)/(y1*h)-1)<c)c=t;if(y0<0&&(t=(Rc-y)/(y0*h)-1)<c)c=t;}
    if(pc){t=(near(x,y,pc)-Rc)/(Math.sqrt(Math.max(vx*vx+vy*vy,rx*rx+ry*ry))*h)-1;if(t<c)c=t;}
    if(c<k){if(c<1)return 0;k=c;}
    for(let j=0;j<n;j++){const o=B[j];if(j===i||!o.on)continue;
      const dx=o.x-x,dy=o.y-y,ox=R*o.wy,oy=-R*o.wx,a1=dx*vx+dy*vy,a2=dx*rx+dy*ry,still=!(o.vx||o.vy||ox||oy);let a=a1>a2?a1:a2;if(a<0)a=0; // times the distance
      if(!still){if(j<i)continue;const b1=-dx*o.vx-dy*o.vy,b2=-dx*ox-dy*oy,m=b1>b2?b1:b2;if(m>0)a+=m;} // both move: done once
      if(a<=0)continue;
      const d=Math.sqrt(dx*dx+dy*dy);t=(d-D)*d/(a*h)-1;if(t<k){if(t<1)return 0;k=t;}}}
  return Math.floor(k);
}
// What coast() is asked beside the balls, and tells: x, y = the point the ball of its first stop is watched against (or
// none), d2 and miss = its closest approach there at the end of a step (squared, and signed by the side it passes on);
// went = the ball-steps run (one moving ball for one step).
export interface Watch{on:boolean;x:number;y:number;d2:number;miss:number;went:number}
// n steps of friction on one ball (coast() slows its side spin). Returns the step that brought it to rest, or n + 1.
function glide(b:Ball,n:number,w?:Watch):number{
  const {R,g,h}=P,K=P.mus*(b.glide||1)*g*h,dec=P.mur*g*h,q=2.5/R,hh=h/2;
  let {x,y,vx,vy,wx,wy}=b,rest=n+1,i=1,d2=Infinity,px=0,py=0,bx=0,by=0,bu=0,bv=0;
  if(w){px=w.x;py=w.y;}
  for(;i<=n;i++){ // sliding
    const ux=vx-R*wy,uy=vy+R*wx,us=Math.sqrt(ux*ux+uy*uy);if(!(us>1e-9))break;
    const m=us/3.5,k=K<m?K:m,cx=ux/us*k,cy=uy/us*k,ox=vx,oy=vy;
    vx-=cx;vy-=cy;wx-=q*cy;wy+=q*cx;x+=(ox+vx)*hh;y+=(oy+vy)*hh;
    if(w){const dx=px-x,dy=py-y,d=dx*dx+dy*dy;if(d<d2&&(vx||vy)){d2=d;bx=dx;by=dy;bu=vx;bv=vy;}}
  }
  if(i<=n){ // rolling, until it hits something
    for(;i<=n;i++){
      const sp=Math.sqrt(vx*vx+vy*vy),ox=vx,oy=vy;
      if(sp<=dec){vx=vy=0;x+=ox*hh;y+=oy*hh;rest=i;break;}
      const f=(sp-dec)/sp;vx*=f;vy*=f;x+=(ox+vx)*hh;y+=(oy+vy)*hh;
      if(w){const dx=px-x,dy=py-y,d=dx*dx+dy*dy;if(d<d2){d2=d;bx=dx;by=dy;bu=vx;bv=vy;}}
    }
    wx=-vy/R;wy=vx/R;
  }
  b.x=x;b.y=y;b.vx=vx;b.vy=vy;b.wx=wx;b.wy=wy;
  if(w){w.d2=d2;if(d2<Infinity)w.miss=(bu*by-bv*bx)/Math.sqrt(bu*bu+bv*bv);}
  return rest;
}
// Run up to n quiet steps: until every ball is at rest, or with both until balls s and t (indexes in B) are. w watches ball
// s. Returns the steps run, below zero when it ended for that rest.
export function coast(B:Ball[],n:number,s:number,t:number,w:Watch,both=false):number{
  let last=0,went=0,rest=false;w.d2=Infinity;
  for(let p=-2;p<B.length;p++){ // s and t first: they may end it for the others
    if(p===0&&both&&last<=n){n=last||1;rest=true;}
    const i=p===-2?s:p===-1?(t===s?-1:t):p===s||p===t?-1:p;if(i<0)continue;
    const b=B[i];if(!b.on||!(b.vx||b.vy||b.wx||b.wy||b.wz))continue;
    const r=glide(b,n,w.on&&p===-2?w:undefined);if(r>last)last=r;went+=Math.min(r-1,n);
  }
  w.went=went;
  if(last<=n){for(const b of B)b.wz=0;return -(last||1);} // as step() does once nothing moves
  const dz=2.5*P.musp*P.g/P.R*P.h;for(const b of B){let z=b.on?b.wz:0;if(z){for(let i=0;i<n&&z;i++)z=z>dz?z-dz:z<-dz?z+dz:0;b.wz=z;}}
  return rest?-n:n;
}

// The aim line is the real simulation run ahead on a copy of the table, so it is exact.
// len = metres of path shown after the cue ball's first contact (Infinity = to rest).
// budget caps the cost after that contact, in ball-steps (one moving ball for one step): a hit into the rack or a
// cluster sets many balls moving, and following them all until the first ball has run len can take a whole break.
// The default follows every path to len; the app's guide passes a cap so one aim update fits in a frame.
// follow = false: once the cue ball meets a ball, only that ball is followed on (the guide draws no more of the cue ball).
// For the guides of some cues: ends = stop when the first ball hit has met this many things after the hit (a ball, a
// cushion, a pocket); kick = before its first hit the cue ball's path has no length limit until it has come off more
// than this many cushions. pc = the pieces on the table.
export function predict(B:Ball[],shot:Shot,len:number,stick?:Cue,maxSteps=25000,budget=Infinity,follow=true,ends=Infinity,kick=0,pc?:Pieces){
  const S=B.map(b=>({...b})),ev:Ev[]=[],c=S[0],cue:number[][]=[[c.x,c.y,0]],ob:number[][]=[];
  strike(c,shot,stick);
  let split=-1,hit:Ev|null=null,o:Ball|null=null,cl=0,ol=0,scratch=false,apex=0,rails=0,at=-1,ov=[0,0];const lands:number[][]=[],met:number[][]=[];
  const add=(arr:number[][],b:Ball,count:boolean)=>{const q=arr[arr.length-1],d=q?hyp(b.x-q[0],b.y-q[1]):0;arr.push([b.x,b.y,b.z||0]);return count?d:0;};
  const idle=(b:Ball)=>!b.on||!(b.vx||b.vy||b.wx||b.wy||b.vz);
  const w:Watch={on:false,x:0,y:0,d2:0,miss:0,went:0};let free=0; // the quiet steps ahead
  for(let i=1;i<=maxSteps;i++){
    ev.length=0;let mv=true,ce=false,oe=false,ne:Ev|null=null;
    if(free<=0)free=quiet(S,pc);
    const m=Math.min(free,4-(i-1)%4,maxSteps-i+1),far=m>0&&budget>4*S.length; // to the next point of the path, and the budget cannot run out inside
    if(far){const io=o?S.indexOf(o):0,k=coast(S,m,o&&!follow?io:0,io,w,true);mv=k>0;free-=Math.abs(k);i+=Math.abs(k)-1;
    }else{free--;mv=step(S,ev,pc);}
    if((c.z??0)>apex)apex=c.z!;
    for(const e of ev){
      if(e.t==='land'){if(e.a===0&&split<0)lands.push([e.x,e.y]);continue;}
      if(e.a===0||e.b===0){
        if(e.t==='pocket'||e.t==='off')scratch=true;
        else if(split<0){cue.push([e.x,e.y,c.z||0]);split=cue.length-1;}
        if(e.t==='rail'&&!hit)rails++;
        if(e.t==='bb'&&!hit){hit=e;o=S[e.b!];ob.push([o.x,o.y,0]);at=cue.length;ov=[hyp(o.vx,o.vy),hyp(o.vx-P.R*o.wy,o.vy+P.R*o.wx)];}
        ce=true;
      }
      if(o&&(S[e.a]===o||(e.b!==undefined&&S[e.b]===o))){oe=true;if(e!==hit&&!ne)ne=e;}
    }
    if(i%4===0||ce)if(c.on)cl+=add(cue,c,split>=0);
    if(o&&(i%4===0||oe)&&o.on)ol+=add(ob,o,true);
    if(ne){if(!o!.on)ob.push([ne.x,ne.y,0]);met.push([ob.length-1,ne.t==='bb'?0:ne.t==='rail'?1:2,ne.turn||0]);if(met.length>=ends)break;}
    // Only the cue ball and the first ball it hits are drawn, so stop once both are done, not when the whole table is.
    if(!mv||((idle(c)||o&&!follow)&&(!o||idle(o))))break;
    if(split>=0&&(o?!follow||cl>=len:kick?rails>kick:cl>=len)&&(!o||ol>=len))break;
    if(split>=0&&budget<Infinity){if(far)budget-=w.went;else for(const b of S)if(b.on&&(b.vx||b.vy))budget--;if(budget<0)break;}
  }
  // path points are [x,y,z]; lands = cue ball touchdowns before first contact. For the first ball hit: met = [index in ob,
  // 0 a ball, 1 a cushion, 2 a pocket or off the table, the turn at a cushion] for each thing it met after the hit;
  // ov = its speed and the speed of its contact point on the cloth just after the hit; at = the index in cue of the first point after the hit.
  return {cue,ob,split,hit,scratch,lands,apex,met,at,ov};
}

// Outcome of a shot without drawing anything, for the bot. maxSteps caps the cost (1 step = 1 ms of play);
// settled is false when the cap was hit before the table came to rest.
export function simulate(B:Ball[],shot:Shot,stick?:Cue,maxSteps=12000){
  const S=B.map(b=>({...b})),ev:Ev[]=[],potted:number[]=[],off:number[]=[];let first=-1,n=0,mv=true;
  strike(S[0],shot,stick);
  const w:Watch={on:false,x:0,y:0,d2:0,miss:0,went:0};
  while(mv&&n++<maxSteps){
    const k=Math.min(quiet(S),maxSteps-n+1);if(k){const m=coast(S,k,0,0,w);n+=Math.abs(m)-1;mv=m>0;continue;}
    ev.length=0;mv=step(S,ev);
    for(const e of ev){if(e.t==='pocket')potted.push(e.a);else if(e.t==='off')off.push(e.a);else if(e.t==='bb'&&e.a===0&&first<0)first=e.b!;}}
  return {balls:S,potted,off,scratch:potted.includes(0)||off.includes(0),first,settled:!mv,steps:n};
}
// Balls off the table are judged in src/rules/rules.ts (r.off); the unused jumpRuling is gone (2026-12-23).
