export type Point = [number, number];
export type Motion = 'still' | 'sway' | 'hang' | 'breathe' | 'flap' | 'flicker' | 'orbit' | 'blink';
export type Ramp = [string, string, string, string, string];
export interface Layer {
  id: string;
  motion: Motion;
  phase: number;
  canvas: HTMLCanvasElement;
  alternate?: HTMLCanvasElement;
  closed?: HTMLCanvasElement;
  // Each painted pixel belongs to this layer; transparent pixels have no owner.
}
export const BAYER = [[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
export const palette = {
  ink: ['#243249','#35405a','#4a5069','#62647a','#858196'] as Ramp,
  gold: ['#69444a','#9e614b','#d59450','#f4c76b','#fff0ad'] as Ramp,
  cream: ['#65566b','#a47c80','#d9a88d','#f4d5a3','#fff2cf'] as Ramp,
  red: ['#583149','#873848','#b84843','#e56843','#ffad62'] as Ramp,
  flame: ['#83334b','#c4483d','#ef7340','#ffbb48','#fff3a3'] as Ramp,
  jade: ['#24465b','#276d70','#38927d','#68bb91','#b3e4a2'] as Ramp,
  water: ['#29466a','#356d91','#3b9caf','#72d6cd','#c3f5da'] as Ramp,
  blue: ['#343963','#485ca0','#548ccc','#71d8ec','#d1fbff'] as Ramp,
  leaf: ['#36445c','#456b68','#659678','#a0c58a','#e0e7ab'] as Ramp,
  violet: ['#42365e','#68538a','#9774b0','#c59acb','#f4cdea'] as Ramp,
};
const colors = new Map<string, [number,number,number]>();
function rgb(hex: string): [number,number,number] {
  let c = colors.get(hex);
  if (!c) { c = [parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)]; colors.set(hex,c); }
  return c;
}
export class Painter {
  readonly canvas = document.createElement('canvas');
  private data: ImageData;
  constructor(readonly size = 64) {
    this.canvas.width = this.canvas.height = size;
    this.data = this.canvas.getContext('2d')!.createImageData(size,size);
  }
  dot(x: number,y: number,c: string) {
    x=Math.round(x); y=Math.round(y);
    if(x<0||y<0||x>=this.size||y>=this.size) return;
    const i=(y*this.size+x)*4, v=rgb(c);
    this.data.data.set([v[0],v[1],v[2],255],i);
  }
  shape(points: Point[], ramp: Ramp, texture = 1) {
    const n=this.size, mask=new Uint8Array(n*n);
    let minX=n,minY=n,maxX=0,maxY=0;
    for(const [x,y] of points) { minX=Math.min(minX,x); minY=Math.min(minY,y); maxX=Math.max(maxX,x); maxY=Math.max(maxY,y); }
    minX=Math.max(0,Math.floor(minX)); minY=Math.max(0,Math.floor(minY));
    maxX=Math.min(n-1,Math.ceil(maxX)); maxY=Math.min(n-1,Math.ceil(maxY));
    for(let y=minY;y<=maxY;y++) for(let x=minX;x<=maxX;x++) {
      let inside=false;
      for(let i=0,j=points.length-1;i<points.length;j=i++) {
        const [a,b]=points[i], [c,d]=points[j];
        if((b>y+.5)!==(d>y+.5) && x+.5<(c-a)*(y+.5-b)/(d-b)+a) inside=!inside;
      }
      if(inside) mask[y*n+x]=1;
    }
    for(let y=minY;y<=maxY;y++) for(let x=minX;x<=maxX;x++) if(mask[y*n+x]) {
      const edge=x===0||y===0||x===n-1||y===n-1||!mask[y*n+x-1]||!mask[y*n+x+1]||!mask[(y-1)*n+x]||!mask[(y+1)*n+x];
      const u=(x-minX)/Math.max(1,maxX-minX), v=(y-minY)/Math.max(1,maxY-minY);
      const light=1.05 - .42*u - .65*v;
      const d=(BAYER[y&3][x&3]-7.5)/16 * .22 * texture;
      let shade=light+d>.87?4:light+d>.61?3:light+d>.36?2:light+d>.14?1:0;
      if(edge && (v>.52 || u>.72)) shade=0;
      this.dot(x,y,ramp[shade]);
    }
  }
  oval(x:number,y:number,rx:number,ry:number,r:Ramp,texture=1) {
    const p: Point[]=[];
    for(let i=0;i<24;i++) {const a=i*Math.PI/12; p.push([x+Math.cos(a)*rx,y+Math.sin(a)*ry]);}
    this.shape(p,r,texture);
  }
  line(points: Point[], c: string, width=1) {
    for(let k=1;k<points.length;k++) {
      let [x,y]=points[k-1].map(Math.round); const [ex,ey]=points[k].map(Math.round);
      const dx=Math.abs(ex-x),dy=-Math.abs(ey-y),sx=x<ex?1:-1,sy=y<ey?1:-1; let err=dx+dy;
      for(;;) {for(let a=0;a<width;a++) for(let b=0;b<width;b++) this.dot(x+a,y+b,c);
        if(x===ex&&y===ey) break; const e=2*err; if(e>=dy){err+=dy;x+=sx;} if(e<=dx){err+=dx;y+=sy;}
      }
    }
  }
  finish() { this.canvas.getContext('2d')!.putImageData(this.data,0,0); return this.canvas; }
}
export class Assembly {
  layers: Layer[]=[];
  layer(id:string,motion:Motion,phase:number,paint:(p:Painter)=>void) {
    const p=new Painter(); paint(p);
    const canvas=p.finish(), layer:Layer={id,motion,phase,canvas};
    if(motion==='blink'||motion==='flicker') {
      const alt=document.createElement('canvas'); alt.width=alt.height=64;
      const c=alt.getContext('2d')!; c.drawImage(canvas,0,0);
      const im=c.getImageData(0,0,64,64), d=im.data;
      if(motion==='blink') {
        let x0=64,x1=0,y0=64,y1=0;
        for(let y=0;y<64;y++) for(let x=0;x<64;x++) if(d[(y*64+x)*4+3]) {
          x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
        }
        d.fill(0);
        const mid=Math.round((y0+y1)/2);
        for(let x=x0;x<=x1;x++) {
          const i=((mid+(x===x0||x===x1?-1:0))*64+x)*4;
          d.set([48,49,70,255],i);
        }
        c.putImageData(im,0,0);layer.closed=alt;
      } else {
        for(let i=0;i<d.length;i+=4) if(d[i+3]) {
          const x=(i/4)%64,y=Math.floor(i/256);
          const delta=((x*7+y*11)%5-2)*9;
          d[i]+=delta;d[i+1]+=delta;d[i+2]+=delta;
        }
        c.putImageData(im,0,0);layer.alternate=alt;
      }
    }
    this.layers.push(layer);
  }
}
// A travelling wave: position shifts the phase so neighboring plants share each gust.
export function wind(t:number, worldX:number, strength:number) {
  return strength * (.56*Math.sin(t*1.65-worldX*.095) + .29*Math.sin(t*2.5-worldX*.17) + .15*Math.sin(t*.7-worldX*.04));
}
export function drawLayers(ctx:CanvasRenderingContext2D, layers:Layer[], x:number,y:number,t:number,worldX:number,strength:number, scale=1) {
  ctx.imageSmoothingEnabled=false;
  for(const l of layers) {
    const w=wind(t,worldX,strength), phase=t*2+l.phase;
    let dx=0,dy=0;
    if(l.motion==='breathe') dy=Math.round(Math.sin(phase)*1.1);
    if(l.motion==='flicker') {
      ctx.drawImage(Math.floor(t*7+l.phase*3)%3===0 ? l.alternate! : l.canvas,x,y,64*scale,64*scale);
      continue;
    }
    if(l.motion==='sway'||l.motion==='hang') {
      for(let row=0;row<64;row++) {
        const weight=l.motion==='sway'?Math.max(0,(52-row)/44):Math.max(0,(row-20)/43);
        const shift=Math.round((w*2.4+Math.sin(phase+row*.07)*.8)*weight);
        ctx.drawImage(l.canvas,0,row,64,1,x+shift*scale,y+row*scale,64*scale,scale);
      }
      continue;
    }
    if(l.motion==='flap') {
      const pose=Math.floor((Math.sin(phase*1.8)+1)*1.49);
      for(let row=0;row<64;row++) {
        const shift=Math.round((pose-1)*Math.max(0,(39-row)/12));
        ctx.drawImage(l.canvas,0,row,64,1,x,y+(row+shift)*scale,64*scale,scale);
      }
      continue;
    }
    if(l.motion==='orbit') {dx=Math.round(Math.cos(phase)*2);dy=Math.round(Math.sin(phase)*2);}
    if(l.motion==='blink' && ((t+l.phase)%4.7)<.16) {
      ctx.drawImage(l.closed!,x,y,64*scale,64*scale);
      continue;
    }
    ctx.drawImage(l.canvas,x+dx*scale,y+dy*scale,64*scale,64*scale);
  }
}
