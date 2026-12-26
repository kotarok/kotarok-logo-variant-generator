// Independently decode the endpoint-form SVG arcs produced by the engine.
// All supported commands are absolute and all arcs are circular.
export function decodePath(d){
 const words=d.trim().split(/\s+/),segments=[];let i=0,p=[0,0],start=p;
 const tau=2*Math.PI,norm=x=>((x%tau)+tau)%tau;
 const number=()=>{const n=Number(words[i++]);if(!Number.isFinite(n))throw Error('Non-finite SVG value');return n;};
 while(i<words.length){
  const c=words[i++];
  if(c==='M'){p=[number(),number()];start=p;continue;}
  if(c==='L'){const q=[number(),number()];segments.push({type:'L',a:p,b:q,at:t=>[p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]}); // at replaced below to capture start
    const a=p;segments.at(-1).at=t=>[a[0]+t*(q[0]-a[0]),a[1]+t*(q[1]-a[1])];p=q;continue;}
  if(c==='Z'){const a=p,b=start;segments.push({type:'L',a,b,at:t=>[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]});p=start;continue;}
  if(c!=='A')throw Error('Unexpected SVG command '+c);
  let rx=number(),ry=number(),rotation=number(),large=number(),sweep=number(),q=[number(),number()];
  if(Math.abs(rx-ry)>1e-10||rotation!==0||!(rx>0)||![0,1].includes(large)||![0,1].includes(sweep))throw Error('Expected a positive true circular arc');
  const dx=(p[0]-q[0])/2,dy=(p[1]-q[1])/2,h2=dx*dx+dy*dy;
  if(h2<1e-28)throw Error('Coincident arc endpoints');
  const r=Math.max(rx,Math.sqrt(h2)),k=(large===sweep?-1:1)*Math.sqrt(Math.max(0,r*r/h2-1));
  const cx=(p[0]+q[0])/2+k*dy,cy=(p[1]+q[1])/2-k*dx,a=Math.atan2(p[1]-cy,p[0]-cx),b=Math.atan2(q[1]-cy,q[0]-cx);
  const delta=sweep?norm(b-a):-norm(a-b);
  segments.push({type:'A',a:p,b:q,r,rx,delta,center:[cx,cy],at:t=>[cx+r*Math.cos(a+delta*t),cy+r*Math.sin(a+delta*t)]});p=q;
 }
 return segments;
}
