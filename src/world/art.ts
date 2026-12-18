import { wind, BAYER } from '../pixels';
import { WIDTH, HEIGHT, TILE, pond, pondInset, isPath, isLedge, villages, type Facing } from './map';

type Context=CanvasRenderingContext2D;
type Vertex=[number,number];
export const GROUND = '#8ba861';
export const pixelChecks={blits:0,fractional:0};
export function image(c:Context,source:CanvasImageSource,...v:number[]) {
  pixelChecks.blits++;
  if(v.some(n=>!Number.isInteger(n))) {
    pixelChecks.fractional++;
    throw new Error('Fractional overworld blit');
  }
  if(v.length===2)c.drawImage(source,v[0],v[1]);
  else c.drawImage(source,v[0],v[1],v[2],v[3],v[4],v[5],v[6],v[7]);
}
export function box(c:Context,color:string,x:number,y:number,w:number,h:number){
  if(w>0&&h>0){c.fillStyle=color;c.fillRect(x,y,w,h);}
}
export function poly(c:Context,color:string,points:Vertex[]){
  const top=Math.min(...points.map(p=>p[1])),bottom=Math.max(...points.map(p=>p[1]));
  for(let y=top;y<bottom;y++) {
    const hits:number[]=[];
    for(let i=0;i<points.length;i++) {
      const [x1,y1]=points[i],[x2,y2]=points[(i+1)%points.length];
      if((y1>y+.5)===(y2>y+.5))continue;
      hits.push(Math.ceil(x1+(y+.5-y1)*(x2-x1)/(y2-y1)-.5));
    }
    hits.sort((a,b)=>a-b);
    for(let i=0;i+1<hits.length;i+=2)box(c,color,hits[i],y,hits[i+1]-hits[i],1);
  }
}
function canvas(w:number,h:number){
  const surface=document.createElement('canvas');surface.width=w;surface.height=h;
  const c=surface.getContext('2d')!;c.imageSmoothingEnabled=false;
  return {surface,c};
}
function hash(x:number,y:number){return ((Math.imul(x+732,73856093)^Math.imul(y+913,19349663))>>>0);}
function rock(c:Context,x:number,y:number){
  poly(c,'#536b54',[[x-3,y],[x,y-3],[x+4,y-3],[x+6,y],[x+4,y+3],[x-3,y+3]]);
  box(c,'#a7aa82',x,y-2,4,2);box(c,'#75846c',x-2,y,6,2);
}
function paving(c:Context,x:number,y:number){
  box(c,'#a18d65',x,y+4,13,2);box(c,'#bbaa7d',x,y,13,5);
  box(c,'#e1cb93',x+1,y,10,1);box(c,'#c6b287',x+2,y+2,5,1);
}
export function terrain(){
  const {surface,c}=canvas(WIDTH*TILE,HEIGHT*TILE);
  box(c,GROUND,0,0,surface.width,surface.height);
  for(let ty=0;ty<HEIGHT;ty++)for(let tx=0;tx<WIDTH;tx++){
    const x=tx*16,y=ty*16,h=hash(tx,ty),path=isPath(tx,ty);
    if(path){
      box(c,'#ad9968',x,y,16,16);
      const l=isPath(tx-1,ty)?0:2,r=isPath(tx+1,ty)?0:2,t=isPath(tx,ty-1)?0:2,b=isPath(tx,ty+1)?0:2;
      box(c,'#d6bc82',x+l,y+t,16-l-r,16-t-b);
      for(let n=0;n<6;n++) {
        const u=(h>>n*3)&15,v=(h>>((n*5+7)%24))&15;
        if(u>=l&&u<16-r&&v>=t&&v<16-b)box(c,n%3===0?'#ecd59d':'#c5a776',x+u,y+v,1,1);
      }
      if((tx+ty)%7===0)paving(c,x+2,y+6);
    } else {
      const p=h%11;
      for(let i=0;i<5;i++) {
        const u=(h>>(i*5))&15,v=(h>>((i*7+8)%24))&15;
        box(c,i%2?'#779453':'#9cb36c',x+u,y+v,2,1);
      }
      if(p===2){box(c,'#65834d',x+7,y+9,6,2);box(c,'#a8bd70',x+8,y+7,4,2);}
      if(p===7&&tx>9&&tx<38){box(c,'#55754a',x+12,y+10,1,3);box(c,'#f3d59b',x+11,y+8,3,2);}
      if(p===1&&((tx<11)||(tx>36)))rock(c,x+7,y+8);
    }
    if(isLedge(tx,ty)){
      box(c,'#617b4c',x,y+2,16,11);box(c,'#a8bc6c',x,y+1,16,2);
      box(c,'#9a835f',x,y+7,16,5);box(c,'#706447',x,y+11,16,2);
      for(let i=0;i<3;i++)box(c,'#b09a6c',x+1+i*6,y+8,3,1);
    }
  }
  for(let x=18;x<=22;x++){
    const px=x*16,py=7*16;
    box(c,'#544638',px,py+2,16,11);box(c,'#916141',px,py+3,16,2);
    box(c,'#af8051',px,py+10,16,2);
    for(let j=3;j<16;j+=7)box(c,'#c2945d',px+j,py,2,15);
  }
  const flagX=19*16, flagY=7*16;
  box(c,'#593c35',flagX,flagY-12,3,23);
  box(c,'#975e53',flagX+3,flagY-12,26,7);box(c,'#cc8e64',flagX+3,flagY-12,26,1);
  box(c,'#e3bd7c',flagX+14,flagY-10,4,3);
  for(let x=11;x<29;x+=2)if(x<13||x>26){
    const px=x*16,py=16*16;box(c,'#8c714b',px,py,34,3);box(c,'#c5a875',px,py,34,1);
    box(c,'#705b41',px+1,py-3,3,11);box(c,'#cbad75',px+1,py-3,2,5);
  }
  return surface;
}

const roofColors={ red:['#683e45','#974e50','#b96857','#df9472'],blue:['#324d59','#47697b','#648e98','#8eb5af'],gold:['#734d3d','#9c693f','#c18d52','#e0ac63'] };
export function house(c:Context,h:typeof villages[number]){
  const x=h.x*16,y=h.y*16,w=h.w*16;
  box(c,'#667c4f',x-6,y+58,w+13,8);
  box(c,'#594e41',x,y+20,w,42);box(c,'#d0a97a',x+2,y+23,w-4,36);
  box(c,'#e5c797',x+4,y+28,w-8,18);box(c,'#a48261',x+1,y+55,w-2,5);
  for(let i=5;i<w-3;i+=9)box(c,'#b7956c',x+i,y+49,1,9);
  const [shadow,base,mid,light]=roofColors[h.roof];
  poly(c,shadow,[[x-6,y+29],[x+12,y-14],[x+w-13,y-14],[x+w+6,y+29],[x+w+6,y+34],[x-6,y+34]]);
  poly(c,base,[[x-3,y+28],[x+14,y-12],[x+w-15,y-12],[x+w+3,y+28]]);
  poly(c,mid,[[x+3,y+22],[x+15,y-11],[x+w-17,y-11],[x+w-6,y+22]]);
  for(let row=0;row<7;row++){
    const yy=y-10+row*5,cut=Math.max(0,14-row*2);
    box(c,shadow,x+cut,yy+4,w-2*cut,1);
    for(let u=cut+2+row%2*4;u<w-cut-3;u+=8)box(c,light,x+u,yy,4,1);
  }
  box(c,light,x+14,y-13,w-28,2);
  box(c,shadow,x-6,y+30,w+12,4);
  box(c,'#4c4140',x+w-23,y-12,8,17);box(c,'#a28166',x+w-22,y-12,5,15);
  box(c,'#dcc094',x+w-25,y-14,11,3);
  for(const wx of [x+11,x+w-24]){
    box(c,'#5c5044',wx,y+37,14,13);box(c,'#3d5c63',wx+2,y+39,10,9);
    box(c,'#7caaa5',wx+3,y+39,7,6);box(c,'#e8cd99',wx+6,y+38,2,10);
    box(c,'#a08366',wx-1,y+49,16,2);
  }
  const dx=h.door*16;
  box(c,'#604c44',dx,y+39,16,22);box(c,'#93664c',dx+2,y+41,12,19);
  box(c,'#b67e54',dx+3,y+42,3,16);box(c,'#f0cb71',dx+11,y+50,2,2);
  paving(c,dx+1,y+61);
}
export function marker(c:Context,x:number,y:number,shrine:boolean,t:number){
  if(!shrine){
    box(c,'#594738',x+7,y+1,3,14);
    box(c,'#754e3b',x+1,y+1,14,8);box(c,'#c99b60',x+2,y+1,12,6);
    box(c,'#e8ba72',x+3,y+1,9,1);box(c,'#865c46',x+4,y+4,7,1);
    return;
  }
  box(c,'#607957',x-12,y+9,40,8);box(c,'#697363',x-9,y+4,34,12);
  box(c,'#a5a988',x-8,y+3,32,10);box(c,'#c1c3a1',x-8,y+3,29,2);
  box(c,'#684b47',x-2,y-13,3,20);box(c,'#684b47',x+15,y-13,3,20);
  poly(c,'#4d464b',[[x-9,y-11],[x+8,y-23],[x+26,y-11],[x+22,y-7],[x-5,y-7]]);
  poly(c,'#96635f',[[x-6,y-12],[x+8,y-22],[x+23,y-12],[x+19,y-10],[x-3,y-10]]);
  box(c,'#e0ad74',x+5,y-21,6,2);box(c,'#635646',x+4,y-7,8,12);
  box(c,'#f2bc63',x+6,y-6,4,7);box(c,Math.floor(t*4)%3?'#fff0ab':'#e69558',x+7,y-5,2,4);
}
function makeTree(reflection:boolean){
  const {surface,c}=canvas(34,43);
  const dark=reflection?'#376e70':'#3e6248',base=reflection?'#427d79':'#557b4e',mid=reflection?'#4a8780':'#6d9859',light=reflection?'#579189':'#93b365';
  box(c,reflection?'#477878':'#725f47',14,24,6,18);
  box(c,reflection?'#508380':'#9b7b52',15,27,2,14);
  poly(c,dark,[[0,24],[3,13],[9,10],[11,4],[17,0],[24,3],[29,9],[32,17],[34,24],[30,32],[22,36],[9,35],[2,31]]);
  poly(c,base,[[2,22],[6,11],[12,9],[13,4],[19,2],[24,5],[31,19],[31,26],[25,31],[12,33],[5,28]]);
  poly(c,mid,[[4,20],[8,12],[13,10],[16,4],[21,4],[25,9],[27,17],[23,23],[16,26],[6,25]]);
  poly(c,mid,[[12,22],[17,18],[26,16],[30,22],[29,27],[25,30],[15,31],[10,28]]);
  box(c,light,13,8,7,2);box(c,light,6,17,5,2);box(c,light,19,20,6,2);
  for(let i=0;i<24;i++){
    const x=4+hash(i,9)%25,y=7+hash(i,18)%25;
    if((x-17)**2/180+(y-20)**2/128<1)box(c,i%2?light:base,x,y,2,1);
  }
  return surface;
}
const treeSprite=makeTree(false), mirroredTree=makeTree(true);
export function tree(c:Context,x:number,y:number,t:number){
  box(c,'#718b53',x-10,y+11,27,5);box(c,'#647d4b',x-5,y+12,22,3);
  const sway=wind(t,x,1);
  for(let row=0;row<43;row++){
    const shift=Math.round(sway*Math.max(0,31-row)/12);
    image(c,treeSprite,0,row,34,1,x-9+shift,y-27+row,34,1);
  }
}

export function water(c:Context,t:number){
  const {x,y,w,h}=pond;
  // 1. Reflected sky, with bands of light at the near edge.
  for(let row=0;row<h;row++){
    const i=pondInset(row);
    box(c,row<43?'#5d9c9a':row<92?'#6daea6':'#80bbb0',x+i,y+row,w-i*2,1);
  }
  // 2. Deeper teal in the center, with a Bayer transition into the sky.
  for(let row=12;row<h-12;row++){
    const i=pondInset(row)+11;
    box(c,row<46?'#4b8b89':row<105?'#4e9493':'#599f9d',x+i,y+row,w-i*2,1);
    for(let j=0;j<4;j++)if(BAYER[row&3][j]>5) {
      box(c,'#6ca9a1',x+i-2+j,y+row,1,1);
      box(c,'#6ca9a1',x+w-i-2+j,y+row,1,1);
    }
  }
  // 3. Mirrored silhouettes. Reverse source rows and shift by integer wind offsets.
  for(const baseX of [x+11,x+47,x+95,x+140]) for(let row=0;row<26;row++){
    const waterRow=row+5;
    const shift=Math.round(wind(t+row*.1,baseX,1)*3);
    const left=baseX-15+shift,right=left+30,edge=pondInset(waterRow)+3;
    const from=Math.max(left,x+edge),to=Math.min(right,x+w-edge);
    if(from<to&&row%6!==4)image(c,mirroredTree,from-left,42-Math.floor(row*1.43),to-from,1,from,y+waterRow,to-from,1);
  }
  // 4. Stepped littoral band, damp ground, and intermittent foam.
  for(let row=0;row<h;row++){
    const i=pondInset(row);
    if(row>16){
      box(c,'#718759',x+i-3,y+row,3,1);box(c,'#718759',x+w-i,y+row,3,1);
      box(c,'#88b6a3',x+i,y+row,4,1);box(c,'#88b6a3',x+w-i-4,y+row,4,1);
    }
    if(row>h-6)box(c,row<h-3?'#8bb7a1':'#a0ab79',x+i,y+row,w-i*2,1);
    if(row%19===4&&row>33)box(c,'#b1d6bd',x+i+4,y+row,5,1);
  }
  // 5. Back bank and a tide line that creeps by one pixel.
  const tide=Math.round(wind(t,x,1));
  for(let row=0;row<9;row++){
    const i=pondInset(row);
    box(c,row<3?'#405c50':row<7?'#416f68':'#4c8177',x+i,y+row+tide,w-i*2,1);
  }
  // 6. Ripple dashes, sun glints, and bobbing lily pads.
  for(let i=0;i<16;i++){
    const yy=15+hash(i,7)%(h-29), xx=13+hash(i,8)%(w-34);
    if(xx<pondInset(yy)+2||xx>w-pondInset(yy)-10)continue;
    const shift=Math.round(Math.sin(t*2+i)*2);
    box(c,i%3?'#69a9a4':'#a1ccc0',x+xx+shift,y+yy,5+i%5,1);
    if((Math.floor(t*3)+i)%7===0)box(c,'#d9e8bb',x+xx+shift+2,y+yy-1,2,1);
  }
  for(const [u,v] of [[40,64],[114,49],[111,119],[47,131],[73,90]]){
    const px=x+u+Math.round(wind(t,x+u,.9)),py=y+v+Math.round(Math.sin(t*1.7+u));
    box(c,'#487d6b',px-1,py+3,14,1);
    poly(c,'#668e58',[[px,py],[px+4,py-2],[px+10,py-2],[px+13,py],[px+10,py+4],[px+2,py+4]]);
    box(c,'#a4bc73',px+3,py,6,1);box(c,'#4b8a83',px+9,py+1,3,1);
    if(u%2){box(c,'#b77180',px+4,py-2,4,3);box(c,'#f6c9b1',px+5,py-3,2,2);}
  }
}

export function tuft(c:Context,x:number,y:number,t:number){
  const d=Math.round(wind(t,x,1)*2);
  box(c,'#597c4d',x,y+4,8,2);
  for(let k=0;k<3;k++) {
    const px=x+1+k*2;
    for(let row=0;row<6;row++){
      box(c,k===1?'#aaca75':'#6c9355',px+Math.round((d+k-1)*(5-row)/5),y+row,1,1);
    }
  }
}
export function person(c:Context,x:number,y:number,face:Facing,walk:number,tone=0){
  const clothes=['#527d89','#a45e64','#546778','#bd8054'][tone],hi=['#83aca7','#d88b81','#839299','#e7ad73'][tone];
  const ink='#343b43',skin='#e4ae80',light='#ffd7a3',hair=tone===1?'#71615b':'#453d4c';
  const side=face==='left'||face==='right',front=face!=='up',dx=face==='left'?-2:face==='right'?2:0;
  box(c,'#6f8757',x-6,y+1,13,3);
  const a=walk===1?-2:walk===2?2:0;
  box(c,ink,x-4,y-4+(side?0:a),3,5);box(c,ink,x+2,y-4+(side?0:-a),3,5);
  if(side){box(c,ink,x-4-a,y-1,4,2);box(c,ink,x+1+a,y,4,2);}
  box(c,ink,x-6,y-13,13,9);box(c,clothes,x-5,y-12,11,7);
  box(c,hi,x-4,y-12,3,5);box(c,'#e0ab65',x-4,y-6,9,1);
  box(c,skin,x-6+(side?a:0),y-8,2,3);box(c,skin,x+5-(side?a:0),y-8,2,3);
  box(c,ink,x-6,y-23,13,11);box(c,hair,x-5,y-23,11,10);
  if(front){
    box(c,skin,x-4+Math.sign(dx),y-19,9,6);box(c,light,x-4+Math.sign(dx),y-19,7,3);
    box(c,ink,x+dx-2,y-17,1,2);
    if(!side)box(c,ink,x+3,y-17,1,2);
    else box(c,skin,x+dx*2,y-16,2,2);
  }else box(c,'#6a5760',x-3,y-20,7,2);
  if(tone!==1){
    box(c,ink,x-5,y-24,11,4);box(c,clothes,x-4,y-24,9,3);box(c,hi,x-3,y-24,7,1);
    box(c,clothes,x-5+dx,y-21,12,2);
  }else box(c,'#e7b17d',x-4,y-20,8,1);
}
