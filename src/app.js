import {v,mul,dist,dir,PI,fmt,xy,frameHit,segDistance,outline,command} from './geometry.js';
import {axes,defaults,copyCuts,original,grid,aligned,terminal,normalEdge,cutKey,createGenerator} from './generator.js';

const root=document.getElementById('kt-geometry');
const $=s=>root.querySelector(s),$$=s=>Array.from(root.querySelectorAll(s)),ed=$('[data-editor]'),res=$('[data-result]'),gallery=$('[data-gallery]');
const state={...defaults,variants:[],selected:-1};
let cuts=original(),history=[],drag=null,hover=null,lastOutline=null,variantsToken=0;
const generator=createGenerator(state);
const points=()=>grid(state.fine);
function save(){history.push({cuts:copyCuts(cuts),gap:state.gap,radius:state.radius,adaptive:state.adaptive,selected:state.selected});if(history.length>60)history.shift();}
function addCut(e){if(!e||dist(...e)<1e-7||cuts.some(s=>cutKey(s)===cutKey(e)))return false;save();cuts.push(e);state.selected=-1;return true;}
function snap(p,base=null){let pts=points().filter(q=>!base||aligned(base,q));let best=null,bd=.16;for(const q of pts){const d=dist(p,q);if(d<bd){best=q;bd=d;}}return best;}
function nearCut(p){let k=-1,d=.067;cuts.forEach((e,i)=>{let q=segDistance(p,...e);if(q<d){k=i;d=q;}});return k;}
function eraseAt(p){const i=nearCut(p);if(i<0)return false;if(!drag.saved){save();drag.saved=true;}cuts.splice(i,1);state.selected=-1;return true;}
function pointer(e){let r=ed.getBoundingClientRect();return v(-1.13+(e.clientX-r.left)/r.width*2.26,-1.13+(e.clientY-r.top)/r.height*2.26);}
function color(){const c=state.color==='red'?'#EF4036':'#171717',w='#F5F3EF';return state.reverse?[w,c]:[c,w];}
function shape(mode,attrs='',s=1){return mode==='circle'?'<circle cx="0" cy="0" r="'+fmt(s)+'" '+attrs+'/>':'<rect x="'+fmt(-s)+'" y="'+fmt(-s)+'" width="'+fmt(2*s)+'" height="'+fmt(2*s)+'" '+attrs+'/>';}
function pathMarkup(out,fg){return out.paths.map(d=>'<path d="'+d+'" fill="'+fg+'" fill-rule="evenodd"/>').join('');}
function clippedMarkup(out,fg,mode,id){return '<defs><clipPath id="'+id+'" clipPathUnits="userSpaceOnUse">'+shape(mode)+'</clipPath></defs><g clip-path="url(#'+id+')">'+pathMarkup(out,fg)+'</g>';}
function strokeSeg(e,attrs=''){return '<line x1="'+fmt(e[0].x)+'" y1="'+fmt(e[0].y)+'" x2="'+fmt(e[1].x)+'" y2="'+fmt(e[1].y)+'" '+attrs+'/>';}
function exportSvg(out,size=null){
 const [fg,bg]=color(),dims=size?' width="'+size+'" height="'+size+'"':'';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 2 2"'+dims+'>'+(state.frame?shape(state.crop,'fill="'+bg+'"'):'')+clippedMarkup(out,fg,state.crop,'kt-logo-clip')+'</svg>';
}
function exportName(label,ext){
 const slug=String(label).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'logo';
 return 'kotarok-'+slug+'-'+state.crop+'-'+state.color+(state.reverse?'-reverse':'')+(state.frame?'-frame':'')+'.'+ext;
}
function triggerDownload(blob,filename){
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=filename;a.style.display='none';root.appendChild(a);a.click();a.remove();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function downloadSvg(out,label='logo'){
 triggerDownload(new Blob([exportSvg(out)],{type:'image/svg+xml;charset=utf-8'}),exportName(label,'svg'));
 status('SVG downloaded');
}
function downloadPng(out,label='logo',size=1024){
 const svgUrl=URL.createObjectURL(new Blob([exportSvg(out,size)],{type:'image/svg+xml;charset=utf-8'}));
 const img=new Image();
 img.onload=()=>{
   const canvas=document.createElement('canvas');canvas.width=size;canvas.height=size;
   const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,size,size);
   URL.revokeObjectURL(svgUrl);
   const filename=exportName(label,'png');
   if(canvas.toBlob){canvas.toBlob(b=>{if(b){triggerDownload(b,filename);status('PNG downloaded');}else status('PNG export failed');},'image/png');}
   else{const a=document.createElement('a');a.href=canvas.toDataURL('image/png');a.download=filename;a.style.display='none';root.appendChild(a);a.click();a.remove();status('PNG downloaded');}
 };
 img.onerror=()=>{URL.revokeObjectURL(svgUrl);status('PNG export failed');};
 img.src=svgUrl;
}
function options(g=state.gap,r=state.radius){return {gap:g,radius:r,adaptive:state.adaptive,consistent:state.consistent,frame:state.frame};}
function drawEditor(){
 const [fg,bg]=color(),dots=points(),hi=state.tool==='erase'&&hover?nearCut(hover):-1;
 let s=shape('square','fill="'+bg+'" stroke="'+fg+'" stroke-opacity=".22" stroke-width=".006"');
 if(state.crop==='circle')s+=shape('circle','fill="none" stroke="'+fg+'" stroke-opacity=".6" stroke-width=".007" stroke-dasharray=".02 .016"');
 if(state.frame)s+=shape(state.crop,'fill="none" stroke="'+fg+'" stroke-opacity=".4" stroke-width=".006" stroke-dasharray=".02 .016"',1-state.gap/50);
 if(state.guides){for(let a of axes.filter(a=>a!==PI/2))for(let p of dots.filter(p=>terminal(p,mul(dir(a),-1),dots)))s+=strokeSeg([frameHit(p,mul(dir(a),-1)),frameHit(p,dir(a))],'stroke="'+fg+'" stroke-opacity=".13" stroke-width=".003"');}
 for(let i=0;i<cuts.length;i++)s+=strokeSeg(cuts[i],'stroke="'+fg+'" stroke-opacity="'+(i===hi?'.30':'.80')+'" stroke-width="'+(i===hi?.025:.012)+'" stroke-linecap="round"');
 if(state.guides||drag)for(let p of dots)s+='<circle cx="'+fmt(p.x)+'" cy="'+fmt(p.y)+'" r="'+(p.x===0&&p.y===0?.015:.011)+'" fill="'+fg+'" opacity="'+(drag&&drag.start&&!aligned(drag.start,p)&&dist(drag.start,p)>1e-7?.22:.7)+'"/>';
 if(drag&&drag.start){let a=drag.start,b=hover&&snap(hover,a);s+='<circle cx="'+a.x+'" cy="'+a.y+'" r=".030" fill="'+fg+'"/>';if(b){let e=normalEdge(a,b,state.tool==='through',dots);if(e)s+=strokeSeg(e,'stroke="'+fg+'" stroke-width=".020" stroke-linecap="round" stroke-dasharray=".033 .014"');s+='<circle cx="'+b.x+'" cy="'+b.y+'" r=".024" fill="'+fg+'"/>';}}
 else if(hover&&state.tool!=='erase'){let a=snap(hover);if(a)s+='<circle cx="'+a.x+'" cy="'+a.y+'" r=".022" fill="'+fg+'"/>';}
 ed.innerHTML=s;$('[data-lines]').textContent=cuts.length+' lines';
}
function drawResult(){
 let [fg,bg]=color();lastOutline=outline(cuts,state.crop,options());
 let s=shape(state.crop,'fill="'+bg+'"')+clippedMarkup(lastOutline,fg,state.crop,'kt-result-clip');
 if(state.tangents)for(const plan of lastOutline.plans)for(let i=0;i<plan.fillets.length;i++){
   const f=plan.fillets[i];if(!f.curve)continue;const e=f.curve,ct=e.c;
   s+=strokeSeg([e.a,ct],'stroke="'+bg+'" stroke-opacity=".85" stroke-width=".004"')+strokeSeg([e.b,ct],'stroke="'+bg+'" stroke-opacity=".85" stroke-width=".004"');
   s+='<path d="M '+xy(e.a)+command(e)+'" fill="none" stroke="'+fg+'" stroke-width=".008"/>';
   for(let p of [e.a,e.b])s+='<circle cx="'+p.x+'" cy="'+p.y+'" r=".009" fill="'+bg+'" stroke="'+fg+'" stroke-width=".003"/>';
 }
 res.innerHTML=s;$('[data-faces]').textContent=lastOutline.paths.length+' shapes';
 const cs=lastOutline.plans.flatMap(p=>p.corners.flatMap((c,i)=>c.target>0?[p.fillets[i].r/c.target]:[]));
 const limited=cs.filter(k=>k<.999).length;
 $('[data-fit]').textContent=state.radius===0?'Radius 0':state.consistent?'Common radius scale '+Math.round(lastOutline.fit*100)+'%':limited+' / '+cs.length+' corners locally limited';
}
function status(s){$('[data-status]').textContent=s;}
function sync(){
 for(let k of ['gap','radius']){$('[data-'+k+']').value=state[k];$('[data-'+k+'-label]').textContent=Number(state[k].toFixed(1))+'%';}
 $('[data-adaptive]').value=state.adaptive*100;$('[data-adaptive-label]').textContent=Math.round(state.adaptive*100)+'%';
 $('[data-complexity]').value=state.complexity;$('[data-complexity-label]').textContent=state.complexity;
 for(let el of $$('[data-crop]'))el.setAttribute('aria-pressed',String(el.dataset.crop===state.crop));
 for(let el of $$('[data-tool]'))el.setAttribute('aria-pressed',String(el.dataset.tool===state.tool));
 for(let el of $$('[data-color]'))el.setAttribute('aria-pressed',String(el.dataset.color===state.color));
 $('[data-action="undo"]').disabled=!history.length;
}
function render(withGallery=false){sync();drawEditor();drawResult();if(withGallery)drawGallery();}
function drawGallery(){
 const [fg,bg]=color();gallery.innerHTML='';
 state.variants.forEach((a,i)=>{
   const g=a.varyGap?a.gap:state.gap,r=a.varyRadius?a.radius:state.radius,out=outline(a.cuts,state.crop,options(g,r)),tile=document.createElement('div');
   tile.className='kt-variant';
   const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
   svg.setAttribute('class','kt-mini');svg.setAttribute('viewBox','-1.12 -1.12 2.24 2.24');svg.setAttribute('width','200');svg.setAttribute('height','200');svg.setAttribute('overflow','hidden');
   svg.setAttribute('role','img');svg.setAttribute('aria-label',a.kind+' geometry');
   svg.innerHTML=shape(state.crop,'fill="'+bg+'"')+clippedMarkup(out,fg,state.crop,'kt-thumb-clip-'+i);
   const btn=document.createElement('button');btn.type='button';
   btn.setAttribute('aria-pressed',String(state.selected===i));btn.setAttribute('aria-label',a.kind+', '+g+'% gap, '+r+'% radius');
   btn.innerHTML='<span class="kt-desc"><span>'+a.kind+'</span><span class="text-small">'+g+' / '+r+'%</span></span>';
   const select=()=>{save();cuts=copyCuts(a.cuts);state.gap=g;state.radius=r;state.selected=i;render(true);status('');};
   btn.addEventListener('click',select);svg.addEventListener('click',select);
   const actions=document.createElement('div');actions.className='kt-variant-actions';
   const label=a.kind+'-'+(i+1),dlIcon='<svg class="kt-icon" viewBox="0 -960 960 960" aria-hidden="true"><path d="M480-320 280-520l56-58 104 104v-326h80v326l104-104 56 58-200 200ZM240-160q-33 0-56.5-23.5T160-240v-120h80v120h480v-120h80v120q0 33-23.5 56.5T720-160H240Z"/></svg>';
   const svgBtn=document.createElement('button');svgBtn.type='button';svgBtn.className='kt-btn-icon';svgBtn.innerHTML=dlIcon+'SVG';svgBtn.setAttribute('aria-label','Download '+a.kind+' SVG');
   svgBtn.addEventListener('click',()=>downloadSvg(out,label));
   const pngBtn=document.createElement('button');pngBtn.type='button';pngBtn.className='kt-btn-icon';pngBtn.innerHTML=dlIcon+'PNG';pngBtn.setAttribute('aria-label','Download '+a.kind+' PNG');
   pngBtn.addEventListener('click',()=>downloadPng(out,label));
   actions.appendChild(svgBtn);actions.appendChild(pngBtn);
   tile.appendChild(svg);tile.appendChild(btn);tile.appendChild(actions);gallery.appendChild(tile);
 });
}
function generate(){
 const token=++variantsToken,style=$('[data-style]').value,vg=$('[data-vary-gap]').checked,vr=$('[data-vary-radius]').checked;
 const names=generator.names(style),out=[],used=new Set(),btn=$('[data-action="generate"]');btn.disabled=true;status('Generating…');
 const step=()=>{if(token!==variantsToken)return;out.push(generator.candidate(names[out.length],used,vg,vr));
   if(out.length<names.length){setTimeout(step,0);return;}
   state.variants=out;state.selected=-1;drawGallery();btn.disabled=false;status('');
 };setTimeout(step,0);
}
ed.addEventListener('pointerdown',e=>{
 if(e.button!==undefined&&e.button!==0)return;e.preventDefault();const p=pointer(e);hover=p;
 drag={start:state.tool==='erase'?null:snap(p),at:p,saved:false};ed.setPointerCapture?.(e.pointerId);
 if(state.tool==='erase'&&eraseAt(p))render();else drawEditor();
});
ed.addEventListener('pointermove',e=>{hover=pointer(e);if(drag&&state.tool==='erase'&&eraseAt(hover))render();else drawEditor();});
ed.addEventListener('pointerup',e=>{
 if(!drag)return;const p=pointer(e),d=drag;
 if(state.tool!=='erase'&&d.start){let q=snap(p,d.start);if(q)addCut(normalEdge(d.start,q,state.tool==='through',points()));}
 if(state.tool==='erase')eraseAt(p);drag=null;hover=null;render(true);
});
ed.addEventListener('pointercancel',()=>{drag=null;hover=null;render(true);});
ed.addEventListener('pointerleave',()=>{if(!drag){hover=null;drawEditor();}});
for(let b of $$('[data-crop]'))b.addEventListener('click',()=>{state.crop=b.dataset.crop;render(true);});
for(let b of $$('[data-tool]'))b.addEventListener('click',()=>{state.tool=b.dataset.tool;sync();drawEditor();});
for(let b of $$('[data-color]'))b.addEventListener('click',()=>{state.color=b.dataset.color;render(true);});
for(let k of ['gap','radius','adaptive']){
 const el=$('[data-'+k+']');el.addEventListener('pointerdown',()=>save());
 el.addEventListener('input',()=>{state[k]=+el.value/(k==='adaptive'?100:1);state.selected=-1;render();});
 el.addEventListener('change',()=>drawGallery());
}
for(let k of ['guides','fine','consistent','tangents','reverse','frame'])$('[data-'+k+']').addEventListener('change',e=>{state[k]=e.target.checked;render(k==='consistent'||k==='reverse'||k==='frame');});
$('[data-complexity]').addEventListener('input',e=>{state.complexity=+e.target.value;sync();});
$('[data-action="original"]').addEventListener('click',()=>{save();cuts=original();state.gap=6;state.radius=4.5;state.selected=-1;render(true);});
$('[data-action="undo"]').addEventListener('click',()=>{const h=history.pop();if(!h)return;cuts=h.cuts;state.gap=h.gap;state.radius=h.radius;state.adaptive=h.adaptive;state.selected=h.selected;render(true);});
$('[data-action="clear"]').addEventListener('click',()=>{save();cuts=[];state.selected=-1;render(true);});
$('[data-action="generate"]').addEventListener('click',generate);
$('[data-action="copy"]').addEventListener('click',async()=>{
 const out=lastOutline||outline(cuts,state.crop,options()),svg=exportSvg(out);
 try{await navigator.clipboard.writeText(svg);status('SVG copied');}
 catch(e){try{const field=document.createElement('textarea');field.value=svg;field.style.position='absolute';field.style.opacity='0';root.appendChild(field);field.select();const ok=document.execCommand('copy');field.remove();status(ok?'SVG copied':'Copy unavailable in this view');}catch(e){status('Copy unavailable in this view');}}
});
$('[data-action="download-svg"]').addEventListener('click',()=>downloadSvg(lastOutline||outline(cuts,state.crop,options()),'logo'));
$('[data-action="download-png"]').addEventListener('click',()=>downloadPng(lastOutline||outline(cuts,state.crop,options()),'logo'));
render();generate();
