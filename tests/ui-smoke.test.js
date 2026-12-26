import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// Minimal DOM shim: validates event wiring, not browser layout or visual rendering.
class Element {
 constructor(tag='div',attrs={}){this.tagName=tag.toUpperCase();this.attrs=attrs;this.dataset={};for(const [k,v] of Object.entries(attrs)){if(k.startsWith('data-'))this.dataset[k.slice(5)]=v;}this.children=[];this.listeners={};this.value=attrs.value??'';this.checked='checked' in attrs;this.disabled=false;this.style={};this._inner='';}
 set innerHTML(v){this._inner=v;this.children=[];}
 get innerHTML(){return this._inner;}
 addEventListener(name,fn){(this.listeners[name]??=[]).push(fn);}
 setAttribute(k,v){this.attrs[k]=String(v);}
 getAttribute(k){return this.attrs[k]??null;}
 appendChild(c){this.children.push(c);}
 remove(){}
 click(){this.clicked=true;}
 getBoundingClientRect(){return {left:0,top:0,width:400,height:400};}
 setPointerCapture(){}
 fire(name,extra={}){for(const fn of this.listeners[name]??[])fn({target:this,preventDefault(){},...extra});}
}
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
function mockElements(){
 const result=[];
 for(const m of html.matchAll(/<(button|input|select|svg|span|div)\b([^>]*)>/g)){
  const attrs={};
  for(const a of m[2].matchAll(/([\w-]+)(?:="([^"]*)")?/g))attrs[a[1]]=a[2]??'';
  if(!Object.keys(attrs).some(k=>k.startsWith('data-')))continue;
  const e=new Element(m[1],attrs);
  if(e.tagName==='SELECT'&&'data-style' in attrs)e.value='mix';
  result.push(e);
 }
 return result;
}
test('UI smoke: draw, erase, change crop, select variation, undo, generate',async()=>{
 const els=mockElements(),query=s=>{const m=s.match(/^\[([^=\]]+)(?:="([^"]+)")?\]$/);if(!m)throw Error('Unknown selector '+s);return els.filter(e=>m[1] in e.attrs&&(m[2]===undefined||e.attrs[m[1]]===m[2]));};
 const downloads=[],blobs=new Map();let blobSeq=0;
 const root={querySelector:s=>query(s)[0]??null,querySelectorAll:query,appendChild(c){if(c.tagName==='A')downloads.push({download:c.download,href:c.href,blob:blobs.get(c.href)});}};
 const el=s=>{const e=query(s)[0];assert.ok(e,s);return e;};
 const queue=[],oldDoc=globalThis.document,oldTimer=globalThis.setTimeout,oldImage=globalThis.Image,oldCreateUrl=URL.createObjectURL,oldRevokeUrl=URL.revokeObjectURL;
 globalThis.document={getElementById:id=>id==='kt-geometry'?root:null,createElement:t=>{
   const e=new Element(t);
   if(t==='canvas'){e.getContext=()=>({drawImage(){}});e.toBlob=(cb,type)=>cb(new Blob(['png'],{type}));}
   return e;
 },createElementNS:(_,t)=>new Element(t)};
 globalThis.Image=class{set src(v){this._src=v;this.onload?.();}};
 URL.createObjectURL=b=>{const u='blob:test-'+(++blobSeq);blobs.set(u,b);return u;};
 URL.revokeObjectURL=()=>{};
 globalThis.setTimeout=fn=>{queue.push(fn);return 0;};
 const run=()=>{while(queue.length)queue.shift()();};
 try{
   await import('../src/app.js');run();
   const ed=el('[data-editor]'),res=el('[data-result]'),gallery=el('[data-gallery]');
   assert.equal(gallery.children.length,6);
   assert.equal(String(el('[data-complexity-label]').textContent),'1');
   assert.equal(el('[data-lines]').textContent,'5 lines');
   const initial=res.innerHTML;
   el('[data-crop="circle"]').fire('click');assert.equal(el('[data-lines]').textContent,'5 lines');
   el('[data-crop="square"]').fire('click');assert.equal(res.innerHTML,initial);
   gallery.children[0].children[1].fire('click');
   el('[data-action="undo"]').fire('click');assert.equal(res.innerHTML,initial);
   el('[data-action="clear"]').fire('click');assert.equal(el('[data-lines]').textContent,'0 lines');
   const px=x=>(x+1.13)/2.26*400;
   ed.fire('pointerdown',{button:0,clientX:px(0),clientY:px(0)});
   ed.fire('pointermove',{clientX:px(.5),clientY:px(0)});
   ed.fire('pointerup',{clientX:px(.5),clientY:px(0)});assert.equal(el('[data-lines]').textContent,'1 lines');
   el('[data-tool="erase"]').fire('click');ed.fire('pointerdown',{button:0,clientX:px(.25),clientY:px(0)});ed.fire('pointerup',{clientX:px(.25),clientY:px(0)});
   assert.equal(el('[data-lines]').textContent,'0 lines');
   el('[data-action="original"]').fire('click');assert.equal(res.innerHTML,initial);
   const rev=el('[data-reverse]');
   assert.ok(res.innerHTML.includes('fill="#F5F3EF"')&&res.innerHTML.includes('fill="#EF4036"'));
   rev.checked=true;rev.fire('change');
   assert.ok(res.innerHTML.includes('rect x="-1" y="-1" width="2" height="2" fill="#EF4036"')&&res.innerHTML.includes('fill="#F5F3EF" fill-rule="evenodd"'));
   assert.ok(gallery.children[0].children[0].innerHTML.includes('fill="#EF4036"'));
   el('[data-color="black"]').fire('click');
   assert.ok(res.innerHTML.includes('rect x="-1" y="-1" width="2" height="2" fill="#171717"')&&res.innerHTML.includes('fill="#F5F3EF" fill-rule="evenodd"'));
   rev.checked=false;rev.fire('change');
   assert.ok(res.innerHTML.includes('rect x="-1" y="-1" width="2" height="2" fill="#F5F3EF"')&&res.innerHTML.includes('fill="#171717" fill-rule="evenodd"'));
   el('[data-color="red"]').fire('click');assert.equal(res.innerHTML,initial);
   const frame=el('[data-frame]');
   const copied=[];const oldNav=globalThis.navigator;
   Object.defineProperty(globalThis,'navigator',{value:{clipboard:{writeText:async t=>{copied.push(t);}}},configurable:true});
   try{
     el('[data-action="copy"]').fire('click');
     assert.ok(!copied.at(-1).includes('<rect x="-1" y="-1" width="2" height="2" fill='));
     frame.checked=true;frame.fire('change');
     assert.ok(ed.innerHTML.includes('width="1.76"'));
     assert.ok(res.innerHTML.includes('0.88'));
     rev.checked=true;rev.fire('change');
     el('[data-action="copy"]').fire('click');
     assert.ok(copied.at(-1).includes('<rect x="-1" y="-1" width="2" height="2" fill="#EF4036"/>'));
     frame.checked=false;frame.fire('change');rev.checked=false;rev.fire('change');
     assert.equal(res.innerHTML,initial);
   }finally{Object.defineProperty(globalThis,'navigator',{value:oldNav,configurable:true});}
   el('[data-vary-gap]').checked=true;el('[data-vary-radius]').checked=true;
   el('[data-action="generate"]').fire('click');run();assert.equal(gallery.children.length,6);
   assert.ok(gallery.children.every(t=>t.children[0].innerHTML.includes('clipPath')&&t.children[1].innerHTML.includes('%')));
   gallery.children[0].children[1].fire('click');
   assert.equal(gallery.children[0].children[1].getAttribute('aria-pressed'),'true');
   el('[data-action="download-svg"]').fire('click');
   assert.equal(downloads.at(-1).download,'kotarok-logo-square-red.svg');
   assert.ok((await downloads.at(-1).blob.text()).startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
   el('[data-action="download-png"]').fire('click');
   assert.equal(downloads.at(-1).download,'kotarok-logo-square-red.png');
   assert.equal(downloads.at(-1).blob.type,'image/png');
   const variantActions=gallery.children[0].children[2];
   assert.equal(variantActions.children.length,2);
   variantActions.children[0].fire('click');
   assert.match(downloads.at(-1).download,/^kotarok-[a-z]+-1-square-red\.svg$/);
   assert.ok((await downloads.at(-1).blob.text()).includes('clipPath'));
   variantActions.children[1].fire('click');
   assert.match(downloads.at(-1).download,/^kotarok-[a-z]+-1-square-red\.png$/);
   assert.equal(downloads.at(-1).blob.type,'image/png');
 }finally{globalThis.document=oldDoc;globalThis.setTimeout=oldTimer;globalThis.Image=oldImage;URL.createObjectURL=oldCreateUrl;URL.revokeObjectURL=oldRevokeUrl;}
});
