// PROTOTYPE: makes engine.pieces.mjs from the repo engine (types stripped) by 5 small text changes.
// Adds interior walls (two-sided or one-way), round posts and bumpers to step() and to quiet()'s look-ahead.
import fs from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
const dir = new URL('.', import.meta.url).pathname;
let s = fs.readFileSync(new URL('../../../src/physics/engine.ts', import.meta.url), 'utf8');
fs.writeFileSync(dir + 'engine.base.mjs', stripTypeScriptTypes(s));
const rep = (a, b) => { if (s.split(a).length !== 2) throw Error('patch: not exactly once: ' + a.slice(0, 50)); s = s.replace(a, b); };

// 1. the piece lists. A wall is a cushion segment [x0,y0,x1,y1,nx,ny,1/len^2,side]: side 0 stops a ball from both sides,
// +1 or -1 only a ball on that side of it (a gate). A post is [x,y,radius,kick]: kick = speed it adds on the way out (a bumper).
rep('export const SEGS:number[][]=[],HOLES:number[][]=[];', `export const SEGS:number[][]=[],HOLES:number[][]=[];
export const WALLS:number[][]=[],POSTS:number[][]=[];
export function setPieces(walls=[],posts=[]){WALLS.length=POSTS.length=0;
 for(const [x0,y0,x1,y1,side=0] of walls)for(const f of [0,1]){const a=f?[x1,y1,x0,y0]:[x0,y0,x1,y1],ex=a[2]-a[0],ey=a[3]-a[1],l2=ex*ex+ey*ey,l=Math.sqrt(l2);WALLS.push([...a,-ey/l,ex/l,1/l2,f?-side:side]);}
 for(const p of posts)POSTS.push([p[0],p[1],p[2],p[3]||0]);}
function near(x,y){let d=1e9;
 for(let i=0;i<WALLS.length;i+=2){const s=WALLS[i],ex=s[2]-s[0],ey=s[3]-s[1],qx=x-s[0],qy=y-s[1],t=(qx*ex+qy*ey)*s[6],u=t<0?0:t>1?1:t,dx=qx-ex*u,dy=qy-ey*u,e=Math.sqrt(dx*dx+dy*dy);if(e<d)d=e;}
 for(let i=0;i<POSTS.length;i++){const p=POSTS[i],dx=x-p[0],dy=y-p[1],e=Math.sqrt(dx*dx+dy*dy)-p[2];if(e<d)d=e;}
 return d;}`);
// 2. a ball in the middle of the table is checked too when there are pieces
rep('if(b.x>m&&b.x<L-m&&b.y>m&&b.y<W-m)continue;', 'const inner=b.x>m&&b.x<L-m&&b.y>m&&b.y<W-m;if(inner&&!WALLS.length&&!POSTS.length)continue;');
// 3. walls after the cushions, in the same sweep; a gate's face only from its side
rep('let tb=-1,nx=0,ny=0;', 'let tb=-1,nx=0,ny=0,kick=0;');
rep('for(let q=0;q<SEGS.length;q++){const s=SEGS[q];', 'for(let q=inner?SEGS.length:0,Q=SEGS.length+WALLS.length;q<Q;q++){const s=q<SEGS.length?SEGS[q]:WALLS[q-SEGS.length];');
rep('if(a<Rc&&vn<0){', 'if(a<Rc&&vn<0&&(!s[7]||s[7]===sg)){');
rep('if(t>tb&&u>=-1e-9&&u<=1+1e-9){tb=t;nx=sg*s[4];ny=sg*s[5];pot=false;}}', 'if(t>tb&&u>=-1e-9&&u<=1+1e-9){tb=t;nx=sg*s[4];ny=sg*s[5];pot=false;kick=0;}}');
rep('if(t>tb){const px=qx-b.vx*t,py=qy-b.vy*t,d=hyp(px,py);if(d>0){tb=t;nx=px/d;ny=py/d;pot=false;}}\n      }',
  `if(t>tb){const px=qx-b.vx*t,py=qy-b.vy*t,d=hyp(px,py);if(d>0){tb=t;nx=px/d;ny=py/d;pot=false;kick=0;}}
      }
      for(let q=0;q<POSTS.length;q++){const p=POSTS[q],qx=b.x-p[0],qy=b.y-p[1],rr=Rc+p[2];if(qx*qx+qy*qy>=(rr+m)*(rr+m))continue;
        const t=since(qx,qy,0,b.vx,b.vy,0,rr,win);
        if(t>tb){const px=qx-b.vx*t,py=qy-b.vy*t,d=hyp(px,py);if(d>0){tb=t;nx=px/d;ny=py/d;pot=false;kick=p[3];}}}`);
// 4. a bumper adds its kick along the way out
rep('cushion(b,-nx,-ny);if(b.glide)b.glide=0;', 'cushion(b,-nx,-ny);if(b.glide)b.glide=0;if(kick){b.vx+=nx*kick;b.vy+=ny*kick;}');
// 5. the look-ahead: no quiet steps past a piece
rep('if(c<k){if(c<1)return 0;k=c;}', 'if(WALLS.length||POSTS.length){t=(near(x,y)-Rc)/(Math.sqrt(Math.max(vx*vx+vy*vy,rx*rx+ry*ry))*h)-1;if(t<c)c=t;}\n    if(c<k){if(c<1)return 0;k=c;}');
fs.writeFileSync(dir + 'engine.pieces.mjs', stripTypeScriptTypes(s));
console.log('patched', s.length, 'bytes');
