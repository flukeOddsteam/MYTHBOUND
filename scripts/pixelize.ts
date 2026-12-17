import { PNG } from 'pngjs';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { resolve, join } from 'node:path';

type RGB = [number,number,number];
type Lab = [number,number,number];
type Motion = 'sway'|'hang'|'bob'|'flap'|'flicker'|'orbit'|'blink';
interface Part {
  id:string; file:string; order:number; pivot:[number,number]; motion:Motion;
  amp:number; speed:number; phase:number; alternate?:string; maskColor?:RGB;
}
interface Manifest { species:string; stage:number; canvas:number; parts:Part[] }
interface Raster { size:number; data:Uint8Array }
const root=resolve(import.meta.dirname,'..');
const args=process.argv.slice(2);
const battleSize=Number(args.find(a=>a.startsWith('--size='))?.split('=')[1]??64);
if(![64,96].includes(battleSize)) throw Error('Use --size=64 or --size=96');
const maskInput=args.includes('--input=mask');
function read(path:string):PNG {return PNG.sync.read(readFileSync(path));}
function extractMask(full:PNG, mask:PNG, color:RGB):PNG {
  if(full.width!==mask.width||full.height!==mask.height) throw Error('Mask size mismatch');
  const out=new PNG({width:full.width,height:full.height});
  for(let i=0;i<out.data.length;i+=4) {
    if(mask.data[i]===color[0]&&mask.data[i+1]===color[1]&&mask.data[i+2]===color[2])
      out.data.set(full.data.subarray(i,i+4),i);
  }
  return out;
}
// Exact area integration, with premultiplied alpha to avoid dark edge halos.
function area(src:PNG,size:number):Raster {
  const out=new Uint8Array(size*size*4), sx=src.width/size, sy=src.height/size;
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const x0=x*sx,x1=(x+1)*sx,y0=y*sy,y1=(y+1)*sy;
    let a=0,r=0,g=0,b=0;
    for(let yy=Math.floor(y0);yy<Math.ceil(y1);yy++) for(let xx=Math.floor(x0);xx<Math.ceil(x1);xx++) {
      if(xx>=src.width||yy>=src.height) continue;
      const weight=(Math.min(xx+1,x1)-Math.max(xx,x0))*(Math.min(yy+1,y1)-Math.max(yy,y0));
      const i=(yy*src.width+xx)*4, alpha=src.data[i+3]/255*weight;
      a+=alpha;r+=src.data[i]*alpha;g+=src.data[i+1]*alpha;b+=src.data[i+2]*alpha;
    }
    if(a>=sx*sy*.5) {const i=(y*size+x)*4;out.set([Math.round(r/a),Math.round(g/a),Math.round(b/a),255],i);}
  }
  // Remove isolated pixels and tiny diagonal spurs; preserve thin connected strokes.
  const clean=out.slice();
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const i=(y*size+x)*4;
    if(!out[i+3]) continue;
    let neighbors=0, cardinal=0;
    for(let dy=-1;dy<=1;dy++) for(let dx=-1;dx<=1;dx++) {
      if((!dx&&!dy)||x+dx<0||y+dy<0||x+dx>=size||y+dy>=size) continue;
      if(out[((y+dy)*size+x+dx)*4+3]) {neighbors++;if(!dx||!dy) cardinal++;}
    }
    if(neighbors===0||(neighbors<=2&&cardinal===0)) clean.fill(0,i,i+4);
  }
  return {size,data:clean};
}
const linear=(v:number)=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;};
function lab(c:RGB):Lab {
  const [r,g,b]=c.map(linear);
  const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b);
  const m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b);
  const s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
  return [.2104542553*l+.793617785*m-.0040720468*s,
    1.9779984951*l-2.428592205*m+.4505937099*s,
    .0259040371*l+.7827717662*m-.808675766*s];
}
const dist=(a:Lab,b:Lab)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
function nearest(v:Lab,centers:Lab[]) {
  let best=0,score=Infinity;
  for(let i=0;i<centers.length;i++) {const d=dist(v,centers[i]);if(d<score){score=d;best=i;}}
  return best;
}
function palette(rasters:Raster[],k=24):RGB[] {
  const histogram=new Map<number,number>();
  for(const r of rasters) for(let i=0;i<r.data.length;i+=4) if(r.data[i+3]) {
    const key=(r.data[i]>>3)<<10|(r.data[i+1]>>3)<<5|(r.data[i+2]>>3);
    histogram.set(key,(histogram.get(key)??0)+1);
  }
  const samples=[...histogram].map(([key,weight])=>{
    const rgb:RGB=[((key>>10)&31)*8+4,((key>>5)&31)*8+4,(key&31)*8+4];
    return {rgb,lab:lab(rgb),weight};
  }).sort((a,b)=>b.weight-a.weight);
  if(!samples.length) throw Error('No opaque pixels');
  const centers:Lab[]=[samples[0].lab];
  while(centers.length<Math.min(k,samples.length)) {
    let best=samples[0],score=-1;
    for(const s of samples) {
      const d=Math.min(...centers.map(c=>dist(s.lab,c)))*Math.sqrt(s.weight);
      if(d>score){score=d;best=s;}
    }
    centers.push([...best.lab]);
  }
  for(let iter=0;iter<20;iter++) {
    const sums=centers.map(()=>[0,0,0,0]);
    for(const s of samples) {
      const sum=sums[nearest(s.lab,centers)];
      for(let j=0;j<3;j++) sum[j]+=s.lab[j]*s.weight;
      sum[3]+=s.weight;
    }
    for(let i=0;i<centers.length;i++) if(sums[i][3])
      centers[i]=[sums[i][0]/sums[i][3],sums[i][1]/sums[i][3],sums[i][2]/sums[i][3]];
  }
  // Use the closest observed RGB sample for each centroid (no out of gamut colors).
  return centers.map(c=>{
    let best=samples[0],score=Infinity;
    for(const s of samples) {const d=dist(c,s.lab);if(d<score){score=d;best=s;}}
    return best.rgb;
  });
}
function quantize(r:Raster,colors:RGB[],lower:Raster[]):Raster {
  const n=r.size,out=r.data.slice(), labs=colors.map(lab);
  const cache=new Map<number,number>();
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const i=(y*n+x)*4;if(!out[i+3]) continue;
    const key=out[i]<<16|out[i+1]<<8|out[i+2];
    let index=cache.get(key);
    if(index===undefined) {index=nearest(lab([out[i],out[i+1],out[i+2]]),labs);cache.set(key,index);}
    const col=colors[index];
    const neighbor=(xx:number,yy:number)=>xx>=0&&yy>=0&&xx<n&&yy<n&&!!r.data[(yy*n+xx)*4+3];
    const edge=!neighbor(x+1,y)||!neighbor(x,y+1);
    const overlap=lower.some(l=>!!l.data[i+3]);
    if(edge||overlap) {
      // Darken and cool selectively, then map back to the shared palette.
      const cool:RGB=[Math.max(0,col[0]*.78),Math.max(0,col[1]*.82),Math.min(255,col[2]*.9+9)];
      const darker=nearest(lab(cool),labs);
      if(darker!==index) index=darker;
    }
    out.set(colors[index],i);
  }
  return {size:n,data:out};
}
function exportAtlas(stage:number,parts:Part[],raw:PNG[],closed:PNG,colors:RGB[],size:number,mode:string) {
  const rasters=raw.map(p=>area(p,size));
  const processed=rasters.map((r,i)=>quantize(r,colors,rasters.slice(0,i)));
  // Extend lower layers under their neighbors by two pixels. This hidden bleed
  // prevents cracks when independently animated parts move apart.
  const originals=processed.map(r=>r.data.slice());
  for(let k=0;k<processed.length;k++) {
    const dest=processed[k].data, src=originals[k];
    for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
      const i=(y*size+x)*4;
      if(src[i+3]||!originals.slice(k+1).some(d=>d[i+3])) continue;
      let found=false;
      for(let radius=1;radius<=2&&!found;radius++)
        for(let dy=-radius;dy<=radius&&!found;dy++) for(let dx=-radius;dx<=radius;dx++) {
          const xx=x+dx,yy=y+dy;
          if(xx<0||yy<0||xx>=size||yy>=size) continue;
          const j=(yy*size+xx)*4;
          if(src[j+3]) {dest.set(src.subarray(j,j+4),i);found=true;break;}
        }
    }
  }
  const closedRaster=quantize(area(closed,size),colors,[]);
  const slots=processed.length+1,columns=8,rows=Math.ceil(slots/columns);
  const atlas=new PNG({width:columns*size,height:rows*size});
  function place(r:Raster,slot:number) {
    const ox=(slot%columns)*size,oy=Math.floor(slot/columns)*size;
    for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
      const i=(y*size+x)*4,j=((oy+y)*atlas.width+ox+x)*4;
      atlas.data.set(r.data.subarray(i,i+4),j);
    }
    return {x:ox,y:oy,w:size,h:size};
  }
  const entries=parts.map((p,i)=>({
    id:p.id,rect:place(processed[i],i),order:p.order,motion:p.motion,
    pivot:p.pivot.map(v=>Math.round(v/1024*size)),amp:p.amp,speed:p.speed,phase:p.phase,
    ...(p.alternate?{alternate:slots-1}:{})
  }));
  const alternate=place(closedRaster,slots-1);
  const folder=join(root,'public','sprites','kitsune',String(stage));
  mkdirSync(folder,{recursive:true});
  writeFileSync(join(folder,mode+'.png'),PNG.sync.write(atlas));
  writeFileSync(join(folder,mode+'.json'),JSON.stringify({
    species:'kitsune',stage,size,palette:colors,parts:entries,alternate
  },null,2)+'\n');
}
const stages=[1,2,3].map(stage=>{
  const folder=join(root,'art','source','kitsune',String(stage));
  const manifest=JSON.parse(readFileSync(join(folder,'parts.json'),'utf8')) as Manifest;
  const parts=[...manifest.parts].sort((a,b)=>a.order-b.order);
  const full=maskInput?read(join(folder,'full.png')):null,mask=maskInput?read(join(folder,'mask.png')):null;
  const raw=parts.map(p=>maskInput?extractMask(full!,mask!,p.maskColor!):read(join(folder,p.file)));
  const closed=read(join(folder,'eyes-closed.png'));
  return {stage,folder,parts,raw,closed};
});
const colors=palette(stages.flatMap(s=>[...s.raw,s.closed].map(p=>area(p,battleSize))));
for(const s of stages) {
  exportAtlas(s.stage,s.parts,s.raw,s.closed,colors,battleSize,'battle');
  exportAtlas(s.stage,s.parts,s.raw,s.closed,colors,32,'follower');
  copyFileSync(join(s.folder,'full.png'),join(root,'public','sprites','kitsune',String(s.stage),'source.png'));
}
console.log('Kitsune: '+colors.length+' shared colors; battle '+battleSize+'px, follower 32px.');
