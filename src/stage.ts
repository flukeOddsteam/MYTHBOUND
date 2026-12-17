import { BAYER, drawLayers, type Layer } from './pixels';
import type { Species } from './sprites';
export const W=144,H=88;
const themes:Record<Species, string[]> = {
  kitsune:['#18243b','#27334b','#40394e','#65444e','#906052','#bf805a','#e5aa6e','#f7d496'],
  naga:['#122a3c','#1c3949','#28505b','#356569','#47817d','#64a099','#91c5ae','#c1e1bf'],
  garuda:['#282743','#3b3651','#594456','#795560','#a37065','#c89270','#e6b97d','#ffe0a1'],
  kappa:['#1a3038','#29434a','#385950','#4a6e54','#64865b','#82a26b','#aac17f','#d4d79a'],
  bennu:['#292039','#422c43','#613744','#804749','#a75c47','#ce774b','#eea456','#ffcf78'],
  qilin:['#182d3c','#253f4a','#33535a','#456a63','#5d8270','#80a182','#a9c39a','#d5dfb1']
};
const backgrounds=new Map<Species,HTMLCanvasElement>();
function hash(x:number,y:number) {return ((x*73856093)^(y*19349663))>>>0;}
export function background(id:Species) {
  const cached=backgrounds.get(id); if(cached) return cached;
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
  const c=canvas.getContext('2d')!, im=c.createImageData(W,H), pal=themes[id].map(h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)]);
  for(let y=0;y<H;y++) for(let x=0;x<W;x++) {
    const d=Math.hypot((x-72)*.95,(y-38)*1.12), b=BAYER[y&3][x&3]/16;
    let level=y/24+.2;
    if(Math.abs(d-31)<.65||Math.abs(d-35)<.45) level+=1.2;
    if(d<30) level+=.45;
    const ridge=48+Math.round(4*Math.sin(x*.11)+3*Math.sin(x*.22+1));
    const near=58+Math.round(2*Math.sin(x*.19+2)+2*Math.sin(x*.09));
    if(y>ridge) level=1.5+(y-ridge)/19;
    if(y>near) level=1+(y-near)/15;
    if(y>67) level=2.2+(y-67)/23;
    // An engraved floating field dais.
    const e=((x-72)/40)**2+((y-70)/8)**2;
    if(e<1) level=e>.83?4.6:3.2;
    if(y>70 && y<77 && ((x-72)/39)**2+((y-72)/6)**2<1) level=2.4;
    if(Math.abs(e-.72)<.06) level=5.1;
    if(y>78 && hash(x,y)%37===0) level+=1.5;
    if(y<44 && hash(x,y)%337===0) level=6.3;
    const index=Math.max(0,Math.min(7,Math.floor(level+(b-.45)*.7)));
    const i=(y*W+x)*4;im.data.set([...pal[index],255],i);
  }
  c.putImageData(im,0,0);
  const rect=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
  // Corner brackets and fine index marks stay on the native pixel grid.
  for(const [x,y,sx,sy] of [[3,3,1,1],[140,3,-1,1],[3,84,1,-1],[140,84,-1,-1]]) {
    for(let k=0;k<7;k++) {rect(x+sx*k,y,1,1,themes[id][5]);rect(x,y+sy*k,1,1,themes[id][5]);}
    rect(x+sx*2,y+sy*2,1,1,themes[id][6]);
  }
  backgrounds.set(id,canvas);return canvas;
}
export type View='front'|'back'|'follower'|'icon';
export type Direction='down'|'up'|'left'|'right';
const scratch=document.createElement('canvas');scratch.width=scratch.height=64;
export function paintStage(canvas:HTMLCanvasElement,id:Species,layers:Layer[],time:number,strength:number,view:View,_dir:Direction) {
  const c=canvas.getContext('2d')!;c.imageSmoothingEnabled=false;
  c.clearRect(0,0,W,H);c.drawImage(background(id),0,0);
  if(view==='front'||view==='back') {
    drawLayers(c,layers,40,12,time, speciesIndex(id)*23,strength);
  } else {
    const s=scratch.getContext('2d')!;s.imageSmoothingEnabled=false;s.clearRect(0,0,64,64);
    drawLayers(s,layers,0,0,time,speciesIndex(id)*23,strength);
    const size=view==='icon'?24:32;
    const x=72-size/2,y=71-size;
    c.drawImage(scratch,x,y,size,size);
  }
}
function speciesIndex(id:Species) {return ['kitsune','naga','garuda','kappa','bennu','qilin'].indexOf(id);}
