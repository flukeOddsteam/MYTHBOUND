import { BAYER, wind } from './pixels';

type Motion='sway'|'hang'|'bob'|'flap'|'flicker'|'orbit'|'blink';
interface Rect {x:number;y:number;w:number;h:number}
interface Part {
  id:string;rect:Rect;order:number;motion:Motion;pivot:[number,number];
  amp:number;speed:number;phase:number;alternate?:number;blinkRect?:Rect;flickerHz?:number;
}
interface Atlas {
  species:string;stage:number;size:number;palette:[number,number,number][];
  parts:Part[];alternate:Rect;flameColors?:{deepBlue:[number,number,number];brightBlue:[number,number,number]};
}
export interface PaintedSprite {meta:Atlas;image:HTMLImageElement;flicker:HTMLCanvasElement}
export const spriteBase = import.meta.env.BASE_URL + 'sprites/';
function loadImage(url:string):Promise<HTMLImageElement> {
  return new Promise((resolve,reject)=>{
    const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Cannot load '+url));img.src=url;
  });
}
export async function loadSprite(stage:number,mode:'battle'|'follower'='battle',species='kitsune'):Promise<PaintedSprite> {
  const path=spriteBase+species+'/'+stage+'/'+mode;
  const [response,image]=await Promise.all([fetch(path+'.json'),loadImage(path+'.png')]);
  if(!response.ok) throw Error('Cannot load '+path+'.json');
  const meta=await response.json() as Atlas;
  const flicker=document.createElement('canvas');flicker.width=image.width;flicker.height=image.height;
  const c=flicker.getContext('2d',{willReadFrequently:true})!;c.imageSmoothingEnabled=false;c.drawImage(image,0,0);
  const data=c.getImageData(0,0,flicker.width,flicker.height),d=data.data;
  for(const part of meta.parts.filter(p=>p.motion==='flicker'||p.flickerHz)) {
    const r=part.rect;
    for(let y=0;y<r.h;y++) for(let x=0;x<r.w;x++) {
      const i=((r.y+y)*flicker.width+r.x+x)*4;
      if(!d[i+3]) continue;
      if (part.flickerHz && meta.flameColors) {
        const { deepBlue, brightBlue } = meta.flameColors;
        if (deepBlue.every((value, channel) => d[i+channel] === value) && (x+y)%2===0)
          d.set(brightBlue,i);
        continue;
      }
      if((x*7+y*11)%4) continue;
      const target=[d[i]*1.15+4,d[i+1]*1.15+4,d[i+2]*1.15+4];
      let best=meta.palette[0],score=Infinity;
      for(const col of meta.palette) {
        const dist=col.reduce((sum,v,k)=>sum+(v-target[k])**2,0);
        if(dist<score) {score=dist;best=col;}
      }
      d.set(best,i);
    }
  }
  c.putImageData(data,0,0);
  return {meta,image,flicker};
}
export const pixelAudit={blits:0,fractional:0};
function blit(c:CanvasRenderingContext2D,img:CanvasImageSource,r:Rect,x:number,y:number,w=r.w,h=r.h) {
  const coords=[r.x,r.y,r.w,r.h,x,y,w,h];
  pixelAudit.blits++;
  if(coords.some(v=>!Number.isInteger(v))) {pixelAudit.fractional++;throw Error('Fractional pixel destination');}
  c.drawImage(img,r.x,r.y,r.w,r.h,x,y,w,h);
}
function drawPart(c:CanvasRenderingContext2D,s:PaintedSprite,p:Part,t:number,strength:number,animate:boolean) {
  const blink = p.blinkRect && (t*.23+p.order*.037)%1 > .965;
  const r=animate && blink ? p.blinkRect! : p.rect;
  const n=s.meta.size;
  let image:CanvasImageSource=s.image,rect=r,dx=0,dy=0;
  if(!animate) {blit(c,image,r,0,0);return;}
  const phase=t*p.speed*Math.PI*2+p.phase;
  if(p.motion==='bob') dy=Math.round(Math.sin(phase)*p.amp);
  if(p.motion==='orbit') {dx=Math.round(Math.cos(phase)*p.amp);dy=Math.round(Math.sin(phase)*p.amp);}
  if(p.motion==='blink') {
    const head = s.meta.parts.find(part => part.id === 'head' && part.motion === 'bob');
    if (head) dy = Math.round(Math.sin(t*head.speed*Math.PI*2+head.phase)*head.amp);
    if ((t*p.speed+p.phase)%1>.97 && p.alternate!==undefined) rect=s.meta.alternate;
  }
  if(p.flickerHz && Math.floor(t*p.flickerHz+p.phase)%2===0) image=s.flicker;
  if(p.motion==='flicker' && Math.floor(t*p.speed*2)%3===0) image=s.flicker;
  if(p.motion==='flap') {
    const pose=Math.round(Math.sin(phase)*p.amp);
    for(let col=0;col<n;col++) {
      const weight=Math.min(1,Math.abs(col-p.pivot[0])/(n*.4));
      blit(c,image,{x:r.x+col,y:r.y,w:1,h:n},col,Math.round(pose*weight),1,n);
    }
    return;
  }
  if(p.motion==='sway'||p.motion==='hang') {
    const gust=wind(t,p.pivot[0],strength);
    for(let row=0;row<n;row++) {
      const distance=p.motion==='hang'?Math.max(0,row-p.pivot[1]):Math.max(0,p.pivot[1]-row);
      const weight=Math.min(1,distance/(n*.45));
      const shift=Math.round((Math.sin(phase)*p.amp+gust*p.amp)*weight);
      blit(c,image,{x:r.x,y:r.y+row,w:n,h:1},shift,row,n,1);
    }
    return;
  }
  blit(c,image,rect,dx,dy);
}
const revealCanvas=document.createElement('canvas');
const maskCanvas=document.createElement('canvas');
export function renderPainted(
  c:CanvasRenderingContext2D,s:PaintedSprite,t:number,strength:number,
  animate=true,reveal=1,previous?:Set<string>
) {
  const n=s.meta.size;c.imageSmoothingEnabled=false;c.clearRect(0,0,n,n);
  for(const p of s.meta.parts) {
    if(reveal>=1||previous?.has(p.id)) {drawPart(c,s,p,t,strength,animate);continue;}
    if(reveal<=0) continue;
    revealCanvas.width=revealCanvas.height=maskCanvas.width=maskCanvas.height=n;
    const rc=revealCanvas.getContext('2d')!,mc=maskCanvas.getContext('2d')!;
    rc.imageSmoothingEnabled=false;drawPart(rc,s,p,t,strength,animate);
    const im=mc.createImageData(n,n);
    for(let y=0;y<n;y++) for(let x=0;x<n;x++) if(BAYER[y&3][x&3]<Math.floor(reveal*16)) im.data[(y*n+x)*4+3]=255;
    mc.putImageData(im,0,0);rc.globalCompositeOperation='destination-in';rc.drawImage(maskCanvas,0,0);
    blit(c,revealCanvas,{x:0,y:0,w:n,h:n},0,0);
  }
}
