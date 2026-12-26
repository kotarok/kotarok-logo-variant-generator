import {writeFileSync} from 'node:fs';
import {outline} from '../src/geometry.js';
import {defaults} from '../src/generator.js';
import {cases} from '../tests/fixtures.js';
const W=1000,cell=200,stepY=224,H=Math.ceil(cases.length/5)*stepY+36;
let s='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+W+' '+H+'"><rect width="100%" height="100%" fill="#FFFFFF"/>';
for(let i=0;i<cases.length;i++){
 const a=cases[i],x=i%5*cell+cell/2,y=Math.floor(i/5)*stepY;
 s+='<text x="'+x+'" y="'+(y+20)+'" text-anchor="middle" font-family="Arial, sans-serif" font-size="13" fill="#171717">'+a.name+'</text>';
 for(const [j,mode] of ['square','circle'].entries()){
  const out=outline(a.cuts,mode,defaults);
  s+='<g transform="translate('+x+' '+(y+68+j*96)+') scale(40)">'+(mode==='circle'?'<circle r="1" fill="#F5F3EF"/>':'<rect x="-1" y="-1" width="2" height="2" fill="#F5F3EF"/>')+out.paths.map(d=>'<path d="'+d+'" fill="#EF4036" fill-rule="evenodd"/>').join('')+'</g>';
 }
}
s+='</svg>';
writeFileSync(new URL('../docs/regression-baseline.svg',import.meta.url),s+'\n');
