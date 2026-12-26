import {PI,SQ,v,sub,mul,dot,cross,mag,dist,unit,dir,angle,ad,od,key,frameHit,segDistance,exactContours,loopArea,makePlan,solve} from './geometry.js';

export const axes=[0,PI/3,PI/2,2*PI/3],directions=[...axes,...axes.map(a=>a+PI)],families=['Junction','Cadence','Phase','Drift','Facet'];
export const defaults=Object.freeze({crop:'square',tool:'draw',color:'red',reverse:false,frame:false,gap:6,radius:4.5,adaptive:.6,consistent:false,fine:false,guides:true,tangents:false,complexity:1});
export const copyCuts=a=>a.map(([p,q])=>[v(p.x,p.y),v(q.x,q.y)]);
export function original(){let c=v(0,0),m=v(-.5,0);return [[c,v(-1,0)],[c,frameHit(c,dir(-PI/3))],[c,frameHit(c,dir(PI/3))],[m,v(-.5,-1)],[m,v(-.5,1)]];}
export function grid(fine=false){const n=fine?4:2,out=[];for(let j=-2*n;j<=2*n;j++)for(let i=-2*n;i<=2*n;i++){const p=v((i+j/2)/n,j*SQ/(2*n));if(Math.max(Math.abs(p.x),Math.abs(p.y))<1-1e-7)out.push(p);}return out;}
export function aligned(a,b){return dist(a,b)>1e-7&&axes.some(t=>od(angle(sub(b,a)),t)<1e-6);}
export function terminal(p,d,pts){return !pts.some(q=>dot(sub(q,p),d)>1e-7&&Math.abs(cross(sub(q,p),d))<1e-7);}
export function normalEdge(a,b,through=false,pts=grid()){if(!aligned(a,b))return null;const d=unit(sub(b,a));return [through||terminal(a,mul(d,-1),pts)?frameHit(a,mul(d,-1)):a,through||terminal(b,d,pts)?frameHit(b,d):b];}
export function cutKey(e){return e.map(key).sort().join('|');}
export function patternKey(es){return es.map(cutKey).sort().join(';');}
export function chord(p,t){return [frameHit(p,mul(dir(t),-1)),frameHit(p,dir(t))];}
function ray(p,t){return [p,frameHit(p,dir(t))];}
function unique(es){const seen=new Set();return es.filter(e=>{const k=cutKey(e);if(seen.has(k)||dist(...e)<1e-7)return false;seen.add(k);return true;});}
function viableChord(e,es,g){
 let d=unit(sub(e[1],e[0]));return !es.some(f=>{let q=unit(sub(f[1],f[0]));return cutKey(e)===cutKey(f)||(Math.abs(cross(d,q))<1e-6&&Math.abs(cross(sub(f[0],e[0]),d))<g/50+.10);});
}
export function seededRandom(seed=1){let state=seed>>>0;return ()=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state/4294967296;};}
// The browser uses Math.random by default, just as v10 did.
// Inject a seeded RNG in tests to reproduce a candidate batch.
export function createGenerator(settings={},rng=Math.random){
 const state=settings;const pick=a=>a.length?a[Math.floor(rng()*a.length)]:undefined;
 const shuffle=xs=>xs.slice().sort(()=>rng()-.5); // restored v10 behavior
 function structure(kind,g){
 const pts=grid(state.fine),inside=pts.filter(p=>mag(p)<.75),c=pick(inside)||v(0,0),turn=pick([0,PI/3,2*PI/3,PI]),n=state.complexity??1;
 const a=pick(axes),b=pick(axes.filter(t=>od(a,t)>1e-6)),pool=unique(pts.flatMap(p=>axes.map(t=>chord(p,t))));
 let es=[];
 if(kind==='Junction'){
   es=[ray(c,turn),ray(c,turn+2*PI/3),ray(c,turn+4*PI/3)];
   if(n>0){const opts=pts.filter(p=>es.some(e=>segDistance(p,...e)<1e-7&&dist(p,c)>.12));if(opts.length){const q=pick(opts);const t=pick(axes.filter(t=>!aligned(q,c)||od(t,angle(sub(q,c)))>1e-7));if(t!==undefined)es.push(chord(q,t));}}
 }else if(kind==='Cadence'){
   const lines=shuffle(pool.filter(e=>od(angle(sub(e[1],e[0])),a)<1e-6));
   let count=2+Math.min(3,n);
   for(let e of lines)if(es.length<count&&viableChord(e,es,g))es.push(e);
   if(n>0){let x=pick(pool.filter(e=>od(angle(sub(e[1],e[0])),b)<1e-6&&viableChord(e,es,g)));if(x)es.push(x);}
 }else if(kind==='Phase'){
   const f=shuffle(pool.filter(e=>od(angle(sub(e[1],e[0])),a)<1e-6)),h=shuffle(pool.filter(e=>od(angle(sub(e[1],e[0])),b)<1e-6));
   for(let e of f)if(es.length<2+Math.floor(n/2)&&viableChord(e,es,g))es.push(e);
   let k=0;for(let e of h)if(k<1+Math.ceil(n/2)&&viableChord(e,es,g)){es.push(e);k++;}
 }else if(kind==='Drift'){
   const next=inside.filter(p=>aligned(c,p)&&dist(c,p)>.28&&dist(c,p)<1.1),q=pick(next);
   if(q){const base=angle(sub(q,c));es.push([c,q]);let d1=directions.slice().sort((x,y)=>ad(x,base+2*PI/3)-ad(y,base+2*PI/3))[0],d2=directions.slice().sort((x,y)=>ad(x,base-2*PI/3)-ad(y,base-2*PI/3))[0];
     es.push(ray(c,d1),ray(c,d2),ray(q,d1+PI),ray(q,d2+PI));}
   else es=[ray(c,turn),ray(c,turn+2*PI/3),ray(c,turn+4*PI/3)];
 }else{
   const triangles=[];for(let p of inside)if(aligned(c,p))for(let q of inside)if(aligned(q,c)&&aligned(q,p)&&Math.abs(cross(sub(p,c),sub(q,c)))>.06)triangles.push([c,p,q]);
   const tr=pick(triangles);if(tr){let [u,w,z]=tr;es=[[u,w],[w,z],[z,u]];if(n>0)for(let [p,q] of [[u,w],[w,z],[z,u]].slice(0,Math.min(3,n)))es.push(ray(p,angle(sub(p,q))));}
   else es=[ray(c,turn),ray(c,turn+2*PI/3),ray(c,turn+4*PI/3)];
 }
 const extra=n===3?2:n===2?1:0;
 for(let k=0;k<extra;k++){const p=pick(pool.filter(e=>viableChord(e,es,g)&&(od(angle(sub(e[1],e[0])),a)<1e-6||od(angle(sub(e[1],e[0])),b)<1e-6)));if(p)es.push(p);}
 return unique(es);
 }
 function quality(es,g,r){
 let score=0,ratios=[];
 const target=3+(state.complexity??1)*1.5;
 for(let mode of ['square','circle']){
   const loops=exactContours(es,g/50,mode),ps=loops.filter(p=>loopArea(p)>0),areas=ps.map(loopArea);
   if(areas.length<2||areas.length>15)return -40;
   const total=areas.reduce((a,b)=>a+b,0),small=areas.filter(a=>a<.035).length,large=Math.max(...areas);
   if(total<(mode==='square'?1.4:1.05))return -30;
   const plans=loops.map(p=>makePlan(p,r/50,g/50,state.adaptive??.6));solve(plans,false);
   for(let p of plans)for(let i=0;i<p.corners.length;i++){const c=p.corners[i];if(c.target>0)ratios.push(p.fillets[i].r/c.target);}
   score-=Math.abs(areas.length-target)*.4+small*3+Math.max(0,large/total-.66)*6;
 }
 const avg=ratios.length?ratios.reduce((a,b)=>a+b,0)/ratios.length:1;
 const weak=ratios.filter(r=>r<.25).length;
 return 8+score/2+8*avg-1.75*weak+rng()*.35;
 }
 function names(style='mix'){return style==='mix'?shuffle([...families,pick(families)]):Array(6).fill(style);}
 function candidate(kind,used,vg=false,vr=false){
   const g=vg?pick([2,3,4,5,6,7.5,9,10.5]):(state.gap??6),r=vr?pick([1.5,2.5,3.5,4.5,5.5,7,8.5]):(state.radius??4.5);
   let best=null;
   for(let j=0;j<14;j++){
     let es=structure(kind,g),key=patternKey(es);if(used.has(key))continue;
     const score=quality(es,g,r);if(!best||score>best.score)best={cuts:es,kind,gap:g,radius:r,varyGap:vg,varyRadius:vr,score,key};
   }
   if(!best){let es=structure(kind,g);best={cuts:es,kind,gap:g,radius:r,varyGap:vg,varyRadius:vr,key:patternKey(es)};}
   used.add(best.key);return best;
 }
 return {structure,quality,names,candidate};
}
