import { cleanIslands, fireStamp, paintFace, scalePoint, deepBlue, brightBlue, paintCreatureEye, type RGB, type Raster, type Face } from './pixel-polish.ts';
import { PNG } from 'pngjs';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';

type Lab = [number,number,number];
type Motion = 'sway'|'hang'|'bob'|'flap'|'flicker'|'orbit'|'blink';
interface Part {
  id:string; file:string; order:number; pivot:[number,number]; motion:Motion;
  amp:number; speed:number; phase:number; alternate?:string; maskColor?:RGB; face?:Face; eye?:[number,number]; flickerHz?:number;
}
interface Manifest { species:string; stage:number; canvas:number; parts:Part[] }
const root=resolve(import.meta.dirname,'..');
const args=process.argv.slice(2);
const battleSize=Number(args.find(a=>a.startsWith('--size='))?.split('=')[1]??96);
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
function palette(rasters:Raster[],k:number, fixed:RGB[]):RGB[] {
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
  const centers:Lab[]=fixed.map(lab);
  while(centers.length<Math.min(k,fixed.length+samples.length)) {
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
    for(let i=fixed.length;i<centers.length;i++) if(sums[i][3])
      centers[i]=[sums[i][0]/sums[i][3],sums[i][1]/sums[i][3],sums[i][2]/sums[i][3]];
  }
  // Use the closest observed RGB sample for each centroid (no out of gamut colors).
  return centers.map((c,i)=>{
    if (i < fixed.length) return fixed[i];
    let best=samples[0],score=Infinity;
    for(const s of samples) {const d=dist(c,s.lab);if(d<score){score=d;best=s;}}
    return best.rgb;
  });
}
function quantize(raster: Raster, colors: RGB[]): Raster {
  const labs = colors.map(lab);
  const data = raster.data.slice();
  for (let i = 0; i < data.length; i += 4) {
    if (!data[i + 3]) continue;
    data.set(colors[nearest(lab([data[i], data[i + 1], data[i + 2]]), labs)], i);
  }
  return { size: raster.size, data };
}

function shadeMap(colors: RGB[], drop: number) {
  const labs = colors.map(lab);
  return new Map(colors.map((color, i) => {
    const [light, a, b] = labs[i];
    const target: Lab = [light - drop, a * .85, b * .72 - .012];
    const candidates = labs.map((value, index) => ({ value, index }))
      .filter(({ value }) => value[0] < light - .025 && value[2] <= b + .008);
    const shade = candidates.reduce((best, candidate) =>
      dist(candidate.value, target) < dist(best.value, target) ? candidate : best,
      { value: labs[i], index: i });
    return [color.join(','), colors[shade.index]];
  }));
}

function addOutlines(parts: Part[], layers: Raster[], colors: RGB[], stage: number) {
  const depthShade = shadeMap(colors, .105);
  const edgeShade = shadeMap(colors, .19);
  const tailCount = parts.filter(part => part.id.startsWith('tail-')).length;
  for (const [order, part] of parts.entries()) {
    const isTail = part.id.startsWith('tail-');
    if (!/^(tail|body|head|neck|wing|plume|mane|crest|shell|dish|whisker)/.test(part.id)) continue;
    const { size, data } = layers[order];
    const lower = layers.slice(0, order).filter((_, i) =>
      /^(tail|body|head|neck|wing|plume|mane|crest|shell)/.test(parts[i].id));
    const occupied = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < size && y < size && data[(y * size + x) * 4 + 3] === 255;
    const behind = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < size && y < size && lower.some(r => r.data[(y * size + x) * 4 + 3]);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      if (!occupied(x, y)) continue;
      const i = (y * size + x) * 4;
      const boundary = [[x - 1, y], [x, y - 1], [x + 1, y], [x, y + 1]]
        .filter(([nx, ny]) => !occupied(nx, ny));
      const seam = boundary.some(([nx, ny]) => behind(nx, ny) || behind(x, y));
      const shadowEdge = !occupied(x + 1, y) || !occupied(x, y + 1);
      let color: RGB = [data[i], data[i + 1], data[i + 2]];
      if (stage === 3 && isTail && order < tailCount - 3) {
        color = depthShade.get(color.join(','))!;
      }
      if (seam || shadowEdge) color = edgeShade.get(color.join(','))!;
      data.set(color, i);
    }
  }
}

function exportAtlas(species:string,stage:number,parts:Part[],raw:PNG[],closed:PNG|null,colors:RGB[],size:number,mode:string) {
  const processed = raw.map(p => quantize(area(p, size), colors));
  processed.forEach(cleanIslands);
  addOutlines(parts, processed, colors, stage);
  const closedRaster = closed ? quantize(area(closed, size), colors) : {size,data:new Uint8Array(size*size*4)};
  const eyeAlternates = new Map<number, Raster>();
  const eye = parts.findIndex(part => part.face);
  const head = parts.findIndex(part => part.id === 'head');
  if (eye >= 0 && head >= 0) {
    const labColors = colors.map(lab);
    const local = (rgb: RGB) => colors[nearest(lab(rgb), labColors)];
    paintFace(processed[eye], closedRaster, processed[head], parts[eye].pivot,
      parts[eye].face!, local([249, 225, 200]), local([190, 53, 42]));
  }
  parts.forEach((part, i) => {
    if (part.eye) eyeAlternates.set(i, paintCreatureEye(processed[i], part.eye, colors));
    if (part.flickerHz && part.motion === 'orbit') processed[i] = fireStamp(size, part.pivot);
  });
  // Extend lower layers under their neighbors by two pixels. This hidden bleed
  // prevents cracks when independently animated parts move apart.
  const originals=processed.map(r=>r.data.slice());
  for(let k=0;k<processed.length;k++) {
    if (!/^(tail|body|head|neck|wing|plume|mane|crest|shell)/.test(parts[k].id)) continue;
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
  const columns=8, rows=Math.ceil((processed.length+1+eyeAlternates.size)/columns);
  const atlas=new PNG({width:columns*size,height:rows*size});
  function place(r:Raster,slot:number) {
    const ox=(slot%columns)*size,oy=Math.floor(slot/columns)*size;
    for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
      const i=(y*size+x)*4,j=((oy+y)*atlas.width+ox+x)*4;
      atlas.data.set(r.data.subarray(i,i+4),j);
    }
    return {x:ox,y:oy,w:size,h:size};
  }
  let extraSlot=processed.length+1;
  const entries=parts.map((p,i)=>({
    id:p.id,rect:place(processed[i],i),order:p.order,motion:p.motion,
    pivot:scalePoint(p.pivot,size),amp:p.amp,speed:p.speed,phase:p.phase,
    ...(p.flickerHz ? { flickerHz:p.flickerHz } : {}),
    ...(p.alternate?{alternate:processed.length}:{}),
    ...(eyeAlternates.has(i)?{blinkRect:place(eyeAlternates.get(i)!,extraSlot++)}:{})
  }));
  const alternate=place(closedRaster,processed.length);
  const folder=join(root,'public','sprites',species,String(stage));
  mkdirSync(folder,{recursive:true});
  writeFileSync(join(folder,mode+'.png'),PNG.sync.write(atlas));
  writeFileSync(join(folder,mode+'.json'),JSON.stringify({
    species,stage,size,palette:colors,parts:entries,alternate,flameColors:{deepBlue,brightBlue}
  },null,2)+'\n');
}
const sourceRoot = join(root, 'art', 'source');
const speciesIds = readdirSync(sourceRoot, {withFileTypes:true})
  .filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
const stages = speciesIds.flatMap(species => [1, 2, 3].map(stage => {
  const folder = join(sourceRoot, species, String(stage));
  const manifest = JSON.parse(readFileSync(join(folder, 'parts.json'), 'utf8')) as Manifest;
  const parts = [...manifest.parts].sort((a,b) => a.order-b.order);
  const full = maskInput ? read(join(folder, 'full.png')) : null;
  const mask = maskInput ? read(join(folder, 'mask.png')) : null;
  const raw = parts.map(part => maskInput
    ? extractMask(full!, mask!, part.maskColor!) : read(join(folder, part.file)));
  const closed = parts.some(part => part.alternate) ? read(join(folder, 'eyes-closed.png')) : null;
  return {species,stage,folder,parts,raw,closed};
}));
const original = JSON.parse(readFileSync(join(sourceRoot,'kitsune','palette.json'),'utf8')) as RGB[];
const newSamples = stages.filter(stage => stage.species !== 'kitsune')
  .flatMap(stage => stage.raw.map(part => area(part,96)));
const colors = newSamples.length ? palette(newSamples,32,original) : original;
for (const s of stages) {
  exportAtlas(s.species,s.stage,s.parts,s.raw,s.closed,colors,battleSize,'battle');
  exportAtlas(s.species,s.stage,s.parts,s.raw,s.closed,colors,32,'follower');
  copyFileSync(join(s.folder,'full.png'),join(root,'public','sprites',s.species,String(s.stage),'source.png'));
}
console.log(speciesIds.length+' Mythlings: '+colors.length+' shared colors; battle '+battleSize+'px, follower 32px.');
