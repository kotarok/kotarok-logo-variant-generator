// Restored from the v8–v10 conversation implementation.
// Coordinates: master crop = [-1,1]², unit circle centered at (0,0).
export const PI=Math.PI,TAU=2*PI,SQ=Math.sqrt(3),E=1e-9;
export const v=(x,y)=>({x,y}),add=(a,b)=>v(a.x+b.x,a.y+b.y),sub=(a,b)=>v(a.x-b.x,a.y-b.y),mul=(a,k)=>v(a.x*k,a.y*k),dot=(a,b)=>a.x*b.x+a.y*b.y,cross=(a,b)=>a.x*b.y-a.y*b.x,mag=a=>Math.hypot(a.x,a.y),dist=(a,b)=>mag(sub(a,b)),unit=a=>mag(a)>E?mul(a,1/mag(a)):v(0,0),mix=(a,b,t)=>add(a,mul(sub(b,a),t)),clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),dir=t=>v(Math.cos(t),Math.sin(t)),left=a=>v(-a.y,a.x),angle=a=>Math.atan2(a.y,a.x),mod=a=>((a%TAU)+TAU)%TAU,ad=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b))),od=(a,b)=>Math.min(ad(a,b),ad(a,b+PI)),fmt=n=>Number(n.toFixed(12)),xy=p=>fmt(p.x)+' '+fmt(p.y),key=p=>Math.round(p.x*1e7)+','+Math.round(p.y*1e7),pick=a=>a.length?a[Math.floor(Math.random()*a.length)]:undefined;
export const line=(a,b)=>({type:'L',a,b}),arc=(c,r,a0,delta)=>({type:'A',c,r,a0,delta,a:add(c,mul(dir(a0),r)),b:add(c,mul(dir(a0+delta),r))});
export const point=(e,t)=>e.type==='L'?mix(e.a,e.b,t):add(e.c,mul(dir(e.a0+e.delta*t),e.r));
export const tangent=(e,t)=>e.type==='L'?unit(sub(e.b,e.a)):mul(left(dir(e.a0+e.delta*t)),Math.sign(e.delta));
export const length=e=>e.type==='L'?dist(e.a,e.b):e.r*Math.abs(e.delta);
const reverse=e=>e.type==='L'?line(e.b,e.a):arc(e.c,e.r,e.a0+e.delta,-e.delta);
export const part=(e,a,b)=>e.type==='L'?line(point(e,a),point(e,b)):arc(e.c,e.r,e.a0+e.delta*a,e.delta*(b-a));
export function parameter(e,p){
 if(e.type==='L'){const d=sub(e.b,e.a);return dot(sub(p,e.a),d)/dot(d,d);}
 if(dist(p,e.a)<1e-8)return 0;if(dist(p,e.b)<1e-8)return 1;
 const a=angle(sub(p,e.c)),t=mod(Math.sign(e.delta)*(a-e.a0));return t/Math.abs(e.delta);
}
export function on(e,p,tol=1e-7){if(e.type==='A'&&Math.abs(dist(p,e.c)-e.r)>tol)return false;if(e.type==='L'&&Math.abs(cross(sub(p,e.a),tangent(e,0)))>tol)return false;const t=parameter(e,p);return t>=-tol&&t<=1+tol;}
export function intersectSupport(a,b){
 if(a.type==='L'&&b.type==='L'){
   const u=sub(a.b,a.a),w=sub(b.b,b.a),d=cross(u,w);if(Math.abs(d)<1e-11*mag(u)*mag(w))return [];return [add(a.a,mul(u,cross(sub(b.a,a.a),w)/d))];
 }
 if(a.type==='A'&&b.type==='L')return intersectSupport(b,a);
 if(a.type==='L'){
   const u=unit(sub(a.b,a.a)),w=sub(b.c,a.a),t=dot(w,u),h2=b.r*b.r-cross(w,u)**2;if(h2< -1e-10)return [];const h=Math.sqrt(Math.max(0,h2)),p=add(a.a,mul(u,t));return h<1e-8?[p]:[add(p,mul(u,h)),add(p,mul(u,-h))];
 }
 const d=dist(a.c,b.c);if(d<E||d>a.r+b.r+1e-9||d<Math.abs(a.r-b.r)-1e-9)return [];
 const u=unit(sub(b.c,a.c)),x=(d*d+a.r*a.r-b.r*b.r)/(2*d),h2=a.r*a.r-x*x;if(h2< -1e-9)return [];const h=Math.sqrt(Math.max(0,h2)),p=add(a.c,mul(u,x));return h<1e-8?[p]:[add(p,mul(left(u),h)),add(p,mul(left(u),-h))];
}
function coincident(a,b){return a.type===b.type&&(a.type==='A'?dist(a.c,b.c)<1e-8&&Math.abs(a.r-b.r)<1e-8:Math.abs(cross(tangent(a,0),tangent(b,0)))<1e-8&&Math.abs(cross(sub(b.a,a.a),tangent(a,0)))<1e-8);}
function masterBoundary(p){return Math.abs(Math.max(Math.abs(p.x),Math.abs(p.y))-1)<1e-7;}
export function frameHit(p,d){let ts=[];if(Math.abs(d.x)>E)ts.push(((d.x>0?1:-1)-p.x)/d.x);if(Math.abs(d.y)>E)ts.push(((d.y>0?1:-1)-p.y)/d.y);return add(p,mul(d,Math.max(0,Math.min(...ts.filter(t=>t>=-E)))));}
function capsule(a,b,r){const u=unit(sub(b,a)),t=angle(u),n=mul(left(u),r);return [line(sub(a,n),sub(b,n)),arc(b,r,t-PI/2,PI),line(add(b,n),add(a,n)),arc(a,r,t+PI/2,PI)];}
function cropEdges(mode,s=1){if(mode==='circle')return Array.from({length:4},(_,i)=>arc(v(0,0),s,i*PI/2,PI/2));const p=[v(-s,-s),v(s,-s),v(s,s),v(-s,s)];return p.map((a,i)=>line(a,p[(i+1)%4]));}
export function segDistance(p,a,b){const d=sub(b,a),t=clamp(dot(sub(p,a),d)/dot(d,d),0,1);return dist(p,mix(a,b,t));}
function geometryKey(e){return [e.type,key(e.a),key(e.b),e.type==='A'?key(point(e,.5)):''].join(':');}
function mergeLoop(es){
 let out=[];const combine=(a,b)=>{
  if(!coincident(a,b)||dot(tangent(a,1),tangent(b,0))<1-1e-7)return null;
  if(a.type==='L')return line(a.a,b.b);
  if(Math.sign(a.delta)!==Math.sign(b.delta)||Math.abs(a.delta+b.delta)>TAU+1e-7)return null;
  return arc(a.c,a.r,a.a0,a.delta+b.delta);
 };
 for(let e of es){const c=out.length?combine(out[out.length-1],e):null;if(c)out[out.length-1]=c;else out.push(e);}
 if(out.length>1){const c=combine(out[out.length-1],out[0]);if(c){out.pop();out[0]=c;}}
 if(out.length===1&&out[0].type==='A'&&Math.abs(out[0].delta)>TAU-1e-7){let e=out[0];out=[part(e,0,.5),part(e,.5,1)];}
 return out;
}
export function loopArea(es){return es.reduce((s,e)=>s+(e.type==='L'?cross(e.a,e.b):cross(e.c,sub(e.b,e.a))+e.r*e.r*e.delta)/2,0);}
export function loopLength(es){return es.reduce((s,e)=>s+length(e),0);}
export function exactContours(cuts,gap,mode,inset=0){
 const s=Math.max(1e-4,1-inset),outer=cropEdges(mode,s);if(gap<1e-8||!cuts.length)return [mergeLoop(outer)];
 const radius=gap/2,segments=cuts.filter(e=>dist(...e)>E).map(([a,b])=>{let d=unit(sub(b,a));return [masterBoundary(a)?add(a,mul(d,-2.5)):a,masterBoundary(b)?add(b,mul(d,2.5)):b];});
 const primitives=[...outer,...segments.flatMap(([a,b])=>capsule(a,b,radius))],ts=primitives.map(()=>[0,1]);
 for(let i=0;i<primitives.length;i++)for(let j=i+1;j<primitives.length;j++){
   const a=primitives[i],b=primitives[j],xs=coincident(a,b)?[a.a,a.b,b.a,b.b]:intersectSupport(a,b);
   for(const p of xs)if(on(a,p)&&on(b,p)){ts[i].push(clamp(parameter(a,p),0,1));ts[j].push(clamp(parameter(b,p),0,1));}
 }
 const solid=p=>(mode==='circle'?mag(p)<s:Math.max(Math.abs(p.x),Math.abs(p.y))<s)&&!segments.some(([a,b])=>segDistance(p,a,b)<radius);
 const edges=[],out=new Map(),seen=new Set();
 for(let i=0;i<primitives.length;i++){
   const s=primitives[i],t=ts[i].sort((a,b)=>a-b).filter((a,j,ss)=>!j||a-ss[j-1]>1e-8);
   for(let j=0;j<t.length-1;j++){
     let e=part(s,t[j],t[j+1]);if(length(e)<1e-7)continue;
     const p=point(e,.5),n=left(tangent(e,.5)),eps=Math.min(2e-6,length(e)*.08),lo=solid(add(p,mul(n,eps))),hi=solid(add(p,mul(n,-eps)));
     if(lo===hi)continue;if(!lo)e=reverse(e);
     const k=geometryKey(e);if(seen.has(k))continue;seen.add(k);
     e.id=edges.length;edges.push(e);const id=key(e.a);if(!out.has(id))out.set(id,[]);out.get(id).push(e);
   }
 }
 const loops=[],used=new Set();
 for(const f of edges){
   if(used.has(f.id))continue;let e=f,walk=[],local=new Set(),closed=false;
   for(let it=0;it<=edges.length;it++){
     if(local.has(e.id)){closed=e.id===f.id;break;}if(used.has(e.id))break;
     local.add(e.id);walk.push(e);let opts=(out.get(key(e.b))||[]).filter(x=>!used.has(x.id));
     if(!opts.length)break;
     const t=angle(mul(tangent(e,1),-1));opts.sort((a,b)=>mod(t-angle(tangent(a,0)))-mod(t-angle(tangent(b,0))));e=opts[0];
   }
   if(closed&&Math.abs(loopArea(walk))>1e-7){for(const id of local)used.add(id);loops.push(mergeLoop(walk));}
 }
 return loops;
}
// Exact tangent fillets: intersections of signed offset supports.
function offsetSupport(e,s){
 if(e.type==='L'){const d=mul(left(tangent(e,0)),s);return line(add(e.a,d),add(e.b,d));}
 const r=e.r-Math.sign(e.delta)*s;return r>1e-9?arc(e.c,r,e.a0,e.delta):null;
}
function contact(e,c){
 if(e.type==='L'){const u=tangent(e,0);return add(e.a,mul(u,dot(sub(c,e.a),u)));}
 return add(e.c,mul(unit(sub(c,e.c)),e.r));
}
export function cornerAt(a,b,base,gap,adaptive){
 const t1=tangent(a,1),t2=tangent(b,0),turn=Math.atan2(cross(t1,t2),dot(t1,t2)),theta=PI-Math.abs(turn);
 if(Math.abs(turn)<1e-6||theta<1e-7)return {a,b,turn,target:0};
 const nominal=base*Math.pow(clamp(Math.tan(theta/2),.08,2.8),adaptive);
 return {a,b,turn,theta,target:turn>0?nominal:Math.min(nominal,gap/2)};
}
export function tangentFillet(c,r){
 if(r<1e-9||c.target===0)return {entry:1,exit:0,curve:null,r:0};
 const sign=Math.sign(c.turn),a=offsetSupport(c.a,sign*r),b=offsetSupport(c.b,sign*r);if(!a||!b)return null;
 const options=[];
 for(let center of intersectSupport(a,b)){
   const p=contact(c.a,center),q=contact(c.b,center);
   if(!on(c.a,p,2e-7)||!on(c.b,q,2e-7))continue;
   let u=clamp(parameter(c.a,p),0,1),w=clamp(parameter(c.b,q),0,1);
   const t0=angle(sub(p,center)),d=sign*mod(sign*(angle(sub(q,center))-t0));if(Math.abs(d)>PI+1e-7||Math.abs(d)<1e-8)continue;
   const curve=arc(center,r,t0,d);
   if(dot(tangent(curve,0),tangent(c.a,u))<1-1e-6||dot(tangent(curve,1),tangent(c.b,w))<1-1e-6)continue;
   options.push({entry:u,exit:w,curve,r,score:(1-u)*length(c.a)+w*length(c.b)});
 }
 options.sort((a,b)=>a.score-b.score);return options[0]||null;
}
function circleInside(c,r,e){
 if(e.type==='L')return dot(sub(c,e.a),left(tangent(e,0)))>=r-1e-9;
 return e.delta>0?e.r-dist(c,e.c)>=r-1e-9:dist(c,e.c)-e.r>=r-1e-9;
}
export function makePlan(loop,base,gap,adaptive){
 const raw={loop,corners:loop.map((e,i)=>cornerAt(e,loop[(i+1)%loop.length],base,gap,adaptive))};
 const cur=loop.slice(),cs=raw.corners.slice(),skipped=cur.map(()=>[]);
 if(base>=1e-9){
   for(let changed=true;changed&&cur.length>=4;){
     changed=false;const n=cur.length;let best=null;
     for(let i=0;i<n;i++){
       const p=(i+n-1)%n,q=(i+1)%n,c1=cs[p],c2=cs[i],mid=cur[i],midTurn=mid.type==='A'?mid.delta:0;
       if(c1.turn<=0||c2.turn<=0||midTurn<-1e-9||c1.turn+midTurn+c2.turn>=PI-1e-6)continue;
       const comb=cornerAt(cur[p],cur[q],base,gap,adaptive);if(comb.turn<=0||comb.target<=0)continue;
       const cf=tangentFillet(comb,comb.target);if(!cf||!cf.curve)continue;
       const sk=[...skipped[p],mid,...skipped[i]];
       if(!sk.every(e=>circleInside(cf.curve.c,cf.r,e)))continue;
       const len=length(mid);if(!best||len<best.len)best={i,p,comb,sk,len};
     }
     if(best){cs[best.p]=best.comb;skipped[best.p]=best.sk;cur.splice(best.i,1);cs.splice(best.i,1);skipped.splice(best.i,1);changed=true;}
   }
 }
 return {loop:cur,corners:cs,skipped,raw};
}
export function fitAt(plan,scale){
 const fs=plan.corners.map(c=>tangentFillet(c,c.target*scale));if(fs.some(x=>!x))return null;
 for(let i=0;i<fs.length;i++){
   const prev=fs[(i+fs.length-1)%fs.length],cur=fs[i];
   if(prev.exit>cur.entry+1e-8)return null;
 }return fs;
}
function maxScale(plan){if(fitAt(plan,1))return 1;let lo=0,hi=1;for(let i=0;i<26;i++){let mid=(lo+hi)/2;if(fitAt(plan,mid))lo=mid;else hi=mid;}return lo;}
function localCorner(c){
 if(c.target<=0)return {entry:1,exit:0,curve:null,r:0};
 let f=tangentFillet(c,c.target);if(f)return f;
 let lo=0,hi=c.target,best=tangentFillet(c,0);
 for(let j=0;j<27;j++){const m=(lo+hi)/2,q=tangentFillet(c,m);if(q){lo=m;best=q;}else hi=m;}
 return best;
}
function localFillets(plan){
 const cs=plan.corners,n=cs.length,fs=cs.map(localCorner);
 for(let pass=0;pass<3;pass++){
   let changed=false;
   for(let i=0;i<n;i++){
     let j=(i+n-1)%n;
     if(fs[j].exit<=fs[i].entry+1e-10)continue;
     const r0=fs[j].r,r1=fs[i].r;let lo=0,hi=1,aa=tangentFillet(cs[j],0),bb=tangentFillet(cs[i],0);
     for(let k=0;k<27;k++){
       const m=(lo+hi)/2,a=tangentFillet(cs[j],r0*m),b=tangentFillet(cs[i],r1*m);
       if(a&&b&&a.exit<=b.entry+1e-10){lo=m;aa=a;bb=b;}else hi=m;
     }
     fs[j]=aa;fs[i]=bb;changed=true;
   }
   if(!changed)break;
 }
 for(let i=0;i<n;i++){
   const j=(i+n-1)%n;if(fs[j].exit>fs[i].entry+1e-8){fs[j]=tangentFillet(cs[j],0);fs[i]=tangentFillet(cs[i],0);}
 }
 return fs;
}
export function solve(plans,consistent){
 let global=1;
 for(;;){
   global=1;
   if(consistent){
     const ss=plans.map(maxScale);global=ss.length?Math.min(...ss):1;
     for(let p of plans){p.scale=global;p.fillets=fitAt(p,global)||fitAt(p,0);}
   }else{
     for(let p of plans){
       p.fillets=localFillets(p);
       let ratios=p.corners.flatMap((c,i)=>c.target>0?[p.fillets[i].r/c.target]:[]);
       p.scale=ratios.length?Math.min(...ratios):1;global=Math.min(global,p.scale);
     }
   }
   let reverted=false;
   for(let p of plans){
     if(!p.skipped||!p.raw)continue;
     if(p.skipped.some((sk,i)=>sk.length&&(!p.fillets[i]?.curve||!sk.every(e=>circleInside(p.fillets[i].curve.c,p.fillets[i].r,e))))){
       p.loop=p.raw.loop;p.corners=p.raw.corners;p.skipped=p.loop.map(()=>[]);reverted=true;
     }
   }
   if(!reverted)break;
 }
 return global;
}
export function command(e){
 if(e.type==='L')return ' L '+xy(e.b);
 if(Math.abs(e.delta)>PI/2+1e-9){
   const N=Math.ceil(Math.abs(e.delta)/(PI/2));let s='';
   for(let j=0;j<N;j++)s+=command(part(e,j/N,(j+1)/N));return s;
 }
 if(fmt(e.r)<=0)return ' L '+xy(e.b);
 return ' A '+fmt(e.r)+' '+fmt(e.r)+' 0 0 '+(e.delta>0?1:0)+' '+xy(e.b);
}
export function pathFor(p){
 const n=p.loop.length;if(!n)return '';
 const f=p.fillets;let d='M '+xy(point(p.loop[0],f[n-1].exit));
 for(let i=0;i<n;i++){let e=p.loop[i],a=f[(i+n-1)%n].exit,b=f[i].entry;if(b>a+1e-9)d+=command(part(e,a,b));if(f[i].curve)d+=command(f[i].curve);}
 return d+' Z';
}
function inLoop(p,es){
 let count=0;const y=p.y+1e-10;
 for(let e of es){
  if(e.type==='L'){const {a,b}=e;if((a.y>y)!==(b.y>y)&&p.x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)count++;}
  else{
   let h=y-e.c.y,d=e.r*e.r-h*h;if(d<=1e-14)continue;let dx=Math.sqrt(d);
   for(let x of [e.c.x-dx,e.c.x+dx])if(x>p.x){const q=v(x,y),t=parameter(e,q);if(t>=-1e-9&&t<1-1e-9&&on(e,q))count++;}
  }
 }return count%2===1;
}
export function outline(paths,mode,o){
 const g=o.gap/50,r=o.radius/50,inset=o.frame?g:0,types=o.consistent?['square','circle']:[mode],maps={};
 for(let m of types)maps[m]=exactContours(paths,g,m,inset).map(p=>makePlan(p,r,g,o.adaptive));
 const fit=solve(types.flatMap(m=>maps[m]),o.consistent),plans=maps[mode],raw=p=>p.raw?p.raw.loop:p.loop,components=plans.filter(p=>loopArea(raw(p))>0).map(p=>({p,h:[]}));
 for(const hole of plans.filter(p=>loopArea(raw(p))<0)){const a=components.filter(c=>inLoop(raw(hole)[0].a,raw(c.p))).sort((a,b)=>loopArea(raw(a.p))-loopArea(raw(b.p)));if(a.length)a[0].h.push(hole);}
 return {paths:components.map(c=>[c.p,...c.h].map(pathFor).join(' ')),fit,plans,allPlans:types.flatMap(m=>maps[m])};
}
