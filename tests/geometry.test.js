import test from 'node:test';
import assert from 'node:assert/strict';
import {v,outline,point,tangent,dot,dist,loopArea,pathFor,PI} from '../src/geometry.js';
import {defaults,grid,normalEdge,aligned,patternKey,createGenerator,seededRandom,copyCuts,chord} from '../src/generator.js';
import {cases} from './fixtures.js';
import {decodePath} from './svg-geometry.js';
const EPS=1e-7;
const close=(a,b,msg='')=>assert.ok(Math.abs(a-b)<EPS,msg+' expected '+b+', got '+a);
function verify(out,mode){
 assert.ok(out.paths.every(d=>!/(NaN|Infinity|undefined)/.test(d)));
 for(const p of out.plans)for(let i=0;i<p.loop.length;i++){
   const c=p.corners[i],f=p.fillets[i],a=p.loop[i],b=p.loop[(i+1)%p.loop.length],prev=p.fillets[(i+p.fillets.length-1)%p.fillets.length];
   assert.ok(prev.exit<=f.entry+1e-8,'adjacent fillets overlap');
   if(f.curve){
     assert.ok(c.target>0&&f.r<=c.target+EPS);
     close(dist(f.curve.a,point(a,f.entry)),0,'entry contact');
     close(dist(f.curve.b,point(b,f.exit)),0,'exit contact');
     close(dot(tangent(f.curve,0),tangent(a,f.entry)),1,'entry tangent');
     close(dot(tangent(f.curve,1),tangent(b,f.exit)),1,'exit tangent');
   }
 }
 for(const path of out.paths)for(const s of decodePath(path))for(let j=0;j<=16;j++){
  const [x,y]=s.at(j/16),m=mode==='circle'?Math.hypot(x,y):Math.max(Math.abs(x),Math.abs(y));
  assert.ok(m<=1+1e-5,'raw SVG path leaves crop: '+m);
 }
}
for(const fixture of cases){
 for(const crop of ['square','circle']){
  test(fixture.name+' / '+crop+' / full target corners',()=>{
    const out=outline(fixture.cuts,crop,defaults),expected=fixture[crop];
    assert.equal(out.paths.length,expected.faces);
    const corners=out.plans.flatMap(p=>p.corners.flatMap((c,i)=>c.target>0?[{c,f:p.fillets[i]}]:[]));
    assert.equal(corners.length,expected.corners,'every expected corner must exist');
    for(const {c,f} of corners){assert.ok(f.curve,'missing fillet');close(f.r,c.target,'full requested target');}
    verify(out,crop);
  });
 }
}
// The user's primary regression report: every right angle, including the four new
// crop intersections, must be present as a radius-accurate arc in the SVG itself.
for(const axis of ['x','y'])for(const offset of [0,.25,-.25,.5,-.5]){
 test('right-angle crop intersection: '+axis+'='+offset,()=>{
   const cuts=axis==='x'?[[v(offset,-1),v(offset,1)]]:[[v(-1,offset),v(1,offset)]];
   for(const gap of [2,6,10])for(const radius of [1.5,4.5,7]){
     for(const consistent of [false,true]){
       // A strict common scale counts the circle contour too, so this particular
       // full-radius square assertion applies to normal local mode.
       const out=outline(cuts,'square',{...defaults,gap,radius,consistent});
       verify(out,'square');
       assert.equal(out.paths.length,2);
       for(const p of out.plans){
         assert.equal(p.corners.length,4);
         for(let j=0;j<4;j++){
           const c=p.corners[j],f=p.fillets[j];
           close(c.theta,PI/2,'right angle');
           assert.ok(f.curve,'right angle was not rounded');
           if(!consistent)close(f.r,radius/50,'right angle radius');
         }
         const arcs=decodePath(pathFor(p)).filter(e=>e.type==='A');
         assert.equal(arcs.length,4,'SVG needs exactly four circular corner arcs per rectangle');
         if(!consistent)for(const e of arcs)close(e.rx,radius/50,'serialized SVG corner radius');
       }
     }
   }
 });
}
test('crop changes only the crop, not master cuts',()=>{
 const cuts=copyCuts(cases[5].cuts),before=patternKey(cuts),a=outline(cuts,'square',defaults);
 outline(cuts,'circle',defaults);
 assert.equal(patternKey(cuts),before);
 assert.deepEqual(outline(cuts,'square',defaults).paths,a.paths);
});
test('grid has no boundary anchors and rejects non-lattice angles',()=>{
 for(const fine of [false,true]){
   const points=grid(fine);
   assert.ok(points.every(p=>Math.max(Math.abs(p.x),Math.abs(p.y))<1));
   const e=normalEdge(v(0,0),v(.5,0),true,points);assert.ok(e);
   close(e[0].x,-1);close(e[1].x,1);
   assert.equal(normalEdge(v(0,0),v(.5,.5),true,points),null);
 }
});
test('zero radius disables fillets, retains geometric cut',()=>{
 const out=outline(cases[1].cuts,'square',{...defaults,radius:0});
 assert.equal(out.paths.length,2);assert.ok(out.plans.every(p=>p.fillets.every(f=>!f.curve)));
});
test('seeded generator replays a batch and preserves allowed angles',()=>{
 const settings={...defaults,complexity:1};
 const a=createGenerator(settings,seededRandom(20261226)),b=createGenerator(settings,seededRandom(20261226)),x=a.names(),y=b.names();
 assert.deepEqual(x,y);
 const u=new Set(),w=new Set();
 for(let i=0;i<x.length;i++){
   const v1=a.candidate(x[i],u,true,true),v2=b.candidate(y[i],w,true,true);
   assert.deepEqual(v1,v2);
   for(const [p,q] of v1.cuts)assert.ok(aligned(p,q),'generated cut angle');
   for(const crop of ['square','circle']){
     const out=outline(v1.cuts,crop,{...defaults,gap:v1.gap,radius:v1.radius});
     assert.ok(out.paths.length>0);verify(out,crop);
   }
 }
});
test('short boundary stub edge does not crush 60-degree corner rounding',()=>{
 // Diagonal through (-0.5, 0) at 120 deg hits x=-1 at y=sqrt(3)/2; with 6% gap its
 // capsule leaves a ~0.014 stub on x=-1 above (-1,1) that must not crush the 60-deg corner.
 const cuts=[chord(v(-.5,0),PI/2),chord(v(0,0),PI/2),chord(v(.75,Math.sqrt(3)/4),PI/2),chord(v(-.5,0),2*PI/3)];
 const expected60=defaults.radius/50*Math.pow(Math.tan(PI/6),defaults.adaptive);
 for(const gap of [6,6.5]){
   const out=outline(cuts,'square',{...defaults,gap});
   verify(out,'square');
   const bottomLeft=out.plans.find(p=>p.loop.some(e=>e.a.x<-.99||e.b.x<-.99)&&p.loop.some(e=>e.a.y>.99||e.b.y>.99));
   assert.ok(bottomLeft,'bottom-left triangle face must exist');
   const c60Index=bottomLeft.corners.findIndex(c=>Math.abs(c.theta-PI/3)<1e-4);
   assert.ok(c60Index>=0,'subsumed 60-degree corner must be present');
   close(bottomLeft.fillets[c60Index].r,expected60,'60-degree corner radius');
   const arcs=decodePath(pathFor(bottomLeft)).filter(e=>e.type==='A');
   assert.ok(arcs.some(a=>Math.abs(a.rx-expected60)<1e-6),'serialized SVG must include full 60-degree arc');
 }
});
test('opposing 30-degree tips across diagonal gap match even with short boundary stub',()=>{
 // Diagonal through (-0.75, -sqrt(3)/4) at 120 deg + vertical cut at x=-0.25 leaves a
 // ~0.0434 stub on y=-1 at the right face top tip; both 30-deg tips must share the same radius.
 const cuts=[chord(v(-.75,-Math.sqrt(3)/4),2*PI/3),chord(v(-.25,Math.sqrt(3)/4),PI/2)];
 const expected30=defaults.radius/50*Math.pow(Math.tan(PI/12),defaults.adaptive);
 for(const consistent of [false,true]){
   const out=outline(cuts,'square',{...defaults,consistent});
   verify(out,'square');
   if(!consistent){
     const thirtyRadii=out.plans.flatMap(p=>p.corners.flatMap((c,i)=>Math.abs(c.theta-PI/6)<1e-4?[p.fillets[i].r]:[]));
     assert.equal(thirtyRadii.length,2,'both opposing 30-degree corners must exist');
     close(thirtyRadii[0],expected30,'left 30-degree tip radius');
     close(thirtyRadii[1],expected30,'right 30-degree tip radius');
     for(const p of out.plans.filter(p=>p.corners.some(c=>Math.abs(c.theta-PI/6)<1e-4))){
       const arcs=decodePath(pathFor(p)).filter(e=>e.type==='A');
       assert.ok(arcs.some(a=>Math.abs(a.rx-expected30)<1e-6),'serialized SVG must include full 30-degree arc');
     }
   }
 }
});
test('top-left 60-degree corner with short boundary stub rounds to full target radius',()=>{
 const cuts=[chord(v(-.5,0),PI/3),chord(v(-.5,0),PI/2),chord(v(-.25,Math.sqrt(3)/4),PI/2),chord(v(0,0),PI/2)];
 const expected60=defaults.radius/50*Math.pow(Math.tan(PI/6),defaults.adaptive);
 const out=outline(cuts,'square',defaults);
 verify(out,'square');
 const topLeft=out.plans.find(p=>p.loop.some(e=>e.a.x<-.99||e.b.x<-.99)&&p.loop.some(e=>e.a.y<-.99||e.b.y<-.99));
 assert.ok(topLeft,'top-left triangle face must exist');
 const c60Index=topLeft.corners.findIndex(c=>Math.abs(c.theta-PI/3)<1e-4);
 assert.ok(c60Index>=0,'subsumed 60-degree corner must be present');
 close(topLeft.fillets[c60Index].r,expected60,'top-left 60-degree corner radius');
 const arcs=decodePath(pathFor(topLeft)).filter(e=>e.type==='A');
 assert.ok(arcs.some(a=>Math.abs(a.rx-expected60)<1e-6),'serialized SVG must include full 60-degree arc');
});
test('frame insets crop boundary by exact gap width in square and circle',()=>{
 for(const fx of [cases[0],cases[1],cases[5],cases[8]]){
   for(const crop of ['square','circle']){
     for(const gap of [4,6,10,14]){
       const limit=1-gap/50;
       const out=outline(fx.cuts,crop,{...defaults,gap,frame:true});
       verify(out,crop);
       assert.ok(out.paths.length>0);
       let maxM=0;
       for(const d of out.paths)for(const s of decodePath(d))for(let j=0;j<=16;j++){
         const [x,y]=s.at(j/16),m=crop==='circle'?Math.hypot(x,y):Math.max(Math.abs(x),Math.abs(y));
         assert.ok(m<=limit+1e-5,'frame path exceeds inset crop: '+m+' > '+limit);
         if(m>maxM)maxM=m;
       }
       assert.ok(Math.abs(maxM-limit)<1e-4,'framed shape must reach inset boundary '+limit+', got '+maxM);
     }
   }
 }
 // Right-angle horizontal cut with frame preserves full corner rounding on all 8 right angles.
 const hOut=outline(cases[1].cuts,'square',{...defaults,frame:true});
 assert.equal(hOut.paths.length,2);
 for(const p of hOut.plans){
   assert.equal(p.corners.length,4);
   for(let j=0;j<4;j++)close(p.fillets[j].r,defaults.radius/50,'framed right-angle radius');
 }
});
