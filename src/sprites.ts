import { Assembly, palette as C, type Point, type Painter } from './pixels';

export type Species = 'kitsune'|'naga'|'garuda'|'kappa'|'bennu'|'qilin';
export const species: Species[] = ['kitsune','naga','garuda','kappa','bennu','qilin'];

function eye(p:Painter,x:number,y:number) {
  p.shape([[x-3,y],[x-1,y-2],[x+2,y-2],[x+3,y],[x+1,y+2],[x-2,y+2]],C.ink);
  p.dot(x,y-1,'#fff2cf'); p.dot(x+1,y,'#72d6cd');
}
function tuft(p:Painter,x:number,y:number,r= C.gold) {
  p.shape([[x-4,y+2],[x-3,y-3],[x,y-8],[x+1,y-4],[x+4,y-6],[x+4,y],[x+1,y+3]],r);
}
function fox(a:Assembly, form:number, back:boolean) {
  const count=[1,3,9][form];
  const tips:Point[]=[[5,35],[4,28],[6,21],[10,15],[16,10],[22,9],[28,11],[33,15],[36,20]];
  const selected=count===1?[tips[3]]:count===3?[tips[1],tips[3],tips[6]]:tips;
  selected.forEach(([tx,ty],i)=>{
    a.layer('tail-'+i,'sway',i*.72,p=>{
      const bx=29,by=43, mx=tx-4,my=by-3;
      // A curved, tapered ribbon gives each tail its own readable tip.
      const sides=(from:number,to:number):Point[]=>{
        const left:Point[]=[],right:Point[]=[];
        for(let j=0;j<=8;j++) {
          const t=from+(to-from)*j/8, u=1-t;
          const x=u*u*bx+2*u*t*mx+t*t*tx, y=u*u*by+2*u*t*my+t*t*ty;
          const dx=2*u*(mx-bx)+2*t*(tx-mx),dy=2*u*(my-by)+2*t*(ty-my);
          const len=Math.hypot(dx,dy)||1;
          const w=(1-t)*1.4+Math.sin(Math.PI*t)*3.1;
          left.push([x-dy/len*w,y+dx/len*w]);right.push([x+dy/len*w,y-dx/len*w]);
        }
        return [...left,...right.reverse()];
      };
      p.shape(sides(0,1),C.red);
      p.shape(sides(.66,1),C.cream);
    });
  });
  a.layer('body','breathe',.5,p=>{
    p.shape([[22,39],[27,33],[38,32],[44,38],[43,47],[39,51],[38,56],[33,56],[32,50],[26,50],[25,55],[20,55],[21,48],[18,45]],C.red);
    p.shape([[35,37],[41,36],[43,42],[40,49],[35,49],[31,43]],C.cream);
    p.line([[21,53],[25,53]],C.ink[1]); p.line([[34,54],[38,54]],C.ink[1]);
  });
  a.layer('ruff','sway',1,p=>{
    p.shape([[32,32],[35,28],[43,29],[48,35],[46,41],[42,39],[40,44],[37,40],[33,42],[34,37],[30,38]],C.cream);
  });
  a.layer('head','breathe',.5,p=>{
    p.shape([[33,28],[31,16],[35,18],[39,24],[45,23],[49,15],[52,17],[51,27],[55,32],[58,35],[53,39],[45,40],[37,36]],C.red);
    p.shape([[33,19],[36,22],[38,27],[34,26]],C.violet);
    p.shape([[48,26],[50,19],[51,19],[50,26]],C.violet);
    if(!back) {p.shape([[43,33],[48,31],[53,33],[57,35],[52,38],[45,38]],C.cream);p.dot(55,34,C.ink[0]);}
    else {p.line([[38,29],[42,32],[46,29]],C.gold[2]);}
  });
  if(!back) a.layer('eye','blink',1.1,p=>eye(p,46,29));
  if(form===2) for(let i=0;i<3;i++) a.layer('foxfire-'+i,'orbit',i*2,p=>{
    const x=8+i*7,y=13+i*4;
    p.shape([[x,y-5],[x+3,y-1],[x+3,y+2],[x,y+4],[x-3,y+1],[x-2,y-2]],C.blue);
    p.dot(x,y,C.blue[4]);
  });
}
function naga(a:Assembly,form:number,back:boolean) {
  a.layer('coil','breathe',.2,p=>{
    p.shape([[14,42],[20,36],[37,35],[48,39],[54,44],[53,51],[47,56],[22,57],[12,53],[9,48]],C.jade);
    p.shape([[17,46],[24,43],[40,43],[47,46],[45,50],[25,52],[17,50]],C.water);
    for(let x=15;x<49;x+=5) p.line([[x,52],[x+2,54],[x+4,52]],C.gold[2]);
  });
  const count=[1,3,7][form];
  for(let i=0;i<count;i++) {
    const f=count===1?.5:i/(count-1), hx=Math.round(12+f*38), hy=Math.round(23-Math.sin(f*Math.PI)*13);
    a.layer('neck-head-'+i,'breathe',i*.65,p=>{
      p.shape([[29,46],[hx-2,hy+10],[hx-3,hy+3],[hx+3,hy+1],[hx+5,hy+9],[37,45]],C.jade);
      p.line([[hx+2,hy+7],[hx+4,hy+12],[32,43]],C.gold[2],2);
      p.shape([[hx-5,hy],[hx-3,hy-4],[hx+2,hy-5],[hx+6,hy-2],[hx+8,hy+1],[hx+5,hy+4],[hx-1,hy+5],[hx-5,hy+3]],C.water);
      tuft(p,hx-1,hy-4);
      if(!back) {p.dot(hx+3,hy-1,C.ink[0]);p.dot(hx+4,hy-2,C.cream[4]);p.line([[hx+4,hy+2],[hx+7,hy+1]],C.gold[3]);}
    });
  }
  a.layer('scale-glints','flicker',.8,p=>{
    for(let x=19;x<48;x+=6) {p.dot(x,40,C.jade[4]);p.dot(x+2,42,C.gold[3]);}
  });
}
function bird(a:Assembly,form:number,back:boolean,fire:boolean) {
  const body=fire?C.flame:C.red;
  if(fire) {
    const n=form===0?1:5;
    for(let i=0;i<n;i++) a.layer('plume-'+i,'hang',i*.8,p=>{
      const tx=5+i*4,ty=53+i*2;
      p.shape([[32,37],[35,42],[28,47],[tx+4,ty-2],[tx,ty],[tx+2,ty-5],[tx-1,ty-3],[tx+4,ty-10],[23,41]],C.flame);
      p.line([[29,42],[22,46],[tx+4,ty-5],[tx+1,ty-2]],C.flame[3]);
    });
  } else a.layer('fan-tail','hang',.3,p=>{
    p.shape([[28,38],[17,34],[10,35],[15,39],[9,40],[16,44],[12,46],[26,47],[32,43]],C.gold);
    p.line([[16,39],[27,42]],C.red[1]);
  });
  if(form>0) for(let side=0;side<2;side++) a.layer('wing-'+side,'flap',side*.6,p=>{
    const pts:Point[]=side===0?[[32,35],[23,24],[12,19],[4,16],[8,26],[13,29],[8,27],[13,34],[20,37],[15,36],[21,43],[31,43]]:
      [[37,34],[42,24],[51,19],[59,15],[56,25],[52,30],[56,28],[52,35],[46,40],[40,43]];
    p.shape(pts,body);
    if(fire) {
      for(let i=0;i<3;i++) {
        const xx=side===0?10+i*4:55-i*4, yy=side===0?23+i*3:22+i*3;
        p.shape([[xx,yy],[xx+2,yy-3],[xx+3,yy+1],[xx+1,yy+4]],C.flame);
      }
    }
    if(side===0) for(let i=0;i<4;i++) p.line([[11+i*4,24+i*3],[20+i*3,33+i*2]],C.gold[2]);
    else for(let i=0;i<3;i++) p.line([[55-i*4,23+i*3],[49-i*3,32+i*2]],C.gold[2]);
  });
  a.layer('bird-body','breathe',.4,p=>{
    if(!fire && form===2) {
      p.shape([[27,33],[36,31],[43,35],[43,43],[39,48],[30,48],[25,41]],C.red);
      p.shape([[28,35],[35,33],[41,35],[39,42],[34,46],[29,42]],C.gold);
      p.line([[30,37],[35,40],[39,36]],C.gold[1]);
      p.shape([[26,35],[22,37],[20,43],[16,44],[17,47],[24,46],[29,40]],C.gold);
      p.shape([[40,36],[46,37],[49,42],[53,43],[53,46],[46,45],[41,41]],C.gold);
    } else if(fire && form>0) {
      p.shape([[24,37],[31,31],[37,32],[42,36],[42,42],[36,48],[27,46],[23,42]],body);
      p.shape([[31,35],[38,34],[40,39],[36,45],[30,44],[27,40]],C.cream);
    } else p.oval(34,40,13,13,body);
    if(!back && (fire||form<2)) p.shape([[33,35],[40,34],[44,40],[41,48],[36,51],[30,47],[28,41]],C.cream);
    else if(back) for(let y=36;y<48;y+=4) p.line([[29,y],[34,y+3],[39,y]],C.gold[2]);
    p.shape([[29,50],[32,50],[32,55],[35,56],[29,56]],C.gold);
    p.shape([[39,49],[42,49],[42,54],[46,55],[39,56]],C.gold);
    p.oval(40,29,10,10,body);
    p.shape([[47,28],[55,31],[49,34],[45,32]],C.gold);
  });
  a.layer('crest',fire?'flicker':'sway',.7,p=>{
    if(form===0) p.shape([[34,22],[34,16],[38,20],[41,15],[42,23]],body);
    else if(fire) p.shape([[33,23],[30,18],[34,18],[36,11],[39,17],[43,12],[42,21],[46,20],[42,25]],C.flame);
    else {p.shape([[33,23],[34,19],[37,18],[39,8],[41,16],[43,18],[45,15],[46,23]],C.gold);p.line([[35,21],[44,21]],C.gold[1]);p.dot(39,16,C.red[3]);}
  });
  if(!back) a.layer('eye','blink',1.6,p=>eye(p,44,27));
  if(fire) a.layer('embers','flicker',1,p=>{
    p.dot(28,15,C.flame[3]);p.dot(25,19,C.flame[4]);p.dot(47,13,C.flame[3]);
  });
}
function kappa(a:Assembly,form:number,back:boolean) {
  a.layer('limbs','breathe',.3,p=>{
    p.shape([[19,39],[25,39],[26,48],[23,54],[16,55],[13,53],[17,50]],C.jade);
    p.shape([[37,43],[43,42],[44,50],[49,53],[48,55],[39,55],[36,51]],C.jade);
    p.shape([[40,34],[45,35],[48,42],[53,44],[51,47],[45,46],[40,41]],C.jade);
  });
  a.layer('shell','breathe',.3,p=>{
    p.shape([[12,35],[18,27],[29,24],[39,27],[46,34],[47,42],[40,49],[27,51],[15,46],[10,41]],C.gold);
    p.shape([[14,35],[20,29],[29,27],[38,30],[43,36],[42,42],[35,46],[23,47],[15,42]],C.leaf);
    p.line([[22,30],[26,35],[24,41],[17,43]],C.ink[1]);
    p.line([[26,35],[34,33],[39,38],[35,44],[24,41]],C.ink[1],2);
    p.line([[34,33],[36,29]],C.gold[3]);
    if(form>0) p.line([[28,36],[33,35],[36,38]],C.leaf[4]);
  });
  a.layer('fringe','sway',.5,p=>{
    p.shape([[33,24],[34,19],[37,20],[39,15],[42,19],[46,15],[47,20],[51,18],[50,24],[46,28],[36,29]],C.ink);
  });
  a.layer('head','breathe',.3,p=>{
    p.shape([[33,25],[38,21],[46,21],[51,25],[54,31],[52,37],[45,40],[37,36],[32,31]],C.jade);
    if(!back) p.shape([[44,30],[51,29],[56,32],[54,35],[48,37],[43,35]],C.gold);
  });
  a.layer('dish','still',0,p=>p.shape([[34,21],[36,17],[46,16],[50,19],[48,23],[40,25],[35,23]],C.gold));
  a.layer('dish-water','flicker',1,p=>{
    p.oval(42,19.5,6,2,C.water);p.line([[38,19],[43,18]],C.water[4]);
  });
  if(!back) a.layer('eye','blink',2,p=>eye(p,48,27));
}
function qilin(a:Assembly,form:number,back:boolean) {
  a.layer('tail','hang',.7,p=>{
    p.shape([[22,37],[16,36],[12,32],[10,34],[11,42],[7,48],[12,47],[18,43],[25,43]],C.jade);
    p.shape([[12,38],[8,41],[5,48],[8,47],[7,52],[13,47],[16,41]],C.flame);
  });
  a.layer('legs','breathe',.4,p=>{
    for(const x of [20,27,36,42]) {
      p.shape([[x,41],[x+5,41],[x+4,50],[x+2,55],[x-2,55],[x,49]],C.jade);
      p.shape([[x-2,53],[x+2,53],[x+3,56],[x-3,56]],C.gold);
    }
  });
  a.layer('body','breathe',.4,p=>{
    p.shape([[17,36],[23,31],[35,32],[41,28],[47,30],[47,38],[42,44],[34,47],[22,46],[17,42]],C.jade);
    for(let y=35;y<=42;y+=3) for(let x=20+(y%2)*2;x<37;x+=5) p.line([[x,y],[x+2,y+2],[x+4,y]],C.jade[3]);
    p.shape([[36,36],[39,24],[43,20],[48,24],[47,34],[43,41]],C.jade);
  });
  a.layer('mane','flicker',.7,p=>{
    p.shape([[43,19],[38,17],[39,22],[34,22],[37,27],[32,30],[35,33],[32,37],[39,35],[43,29]],C.flame);
  });
  a.layer('antlers','sway',.5,p=>{
    p.shape([[43,23],[39,17],[37,11],[39,12],[42,17],[43,10],[45,8],[45,17],[47,21]],C.gold);
    p.shape([[47,22],[48,15],[52,10],[51,16],[55,13],[53,18],[49,24]],C.gold);
  });
  a.layer('face','breathe',.4,p=>{
    p.shape([[41,23],[45,19],[51,21],[53,26],[58,29],[57,33],[51,35],[44,33],[40,29]],C.jade);
    p.shape([[48,29],[54,28],[58,30],[56,33],[50,34]],C.cream);
    if(back) p.line([[43,24],[46,27],[49,24]],C.gold[3]);
  });
  if(!back) a.layer('eye','blink',1,p=>eye(p,50,25));
  a.layer('whisker','hang',1.3,p=>{
    p.line([[55,32],[58,35],[58,40],[55,43]],C.gold[3]);
    p.line([[52,33],[54,38],[51,42]],C.gold[4]);
  });
}
export function buildSprite(id:Species,form=2,back=false) {
  const a=new Assembly();
  switch(id) {
    case 'kitsune':fox(a,form,back);break;
    case 'naga':naga(a,form,back);break;
    case 'garuda':bird(a,form,back,false);break;
    case 'kappa':kappa(a,form,back);break;
    case 'bennu':bird(a,form,back,true);break;
    case 'qilin':qilin(a,form,back);break;
  }
  return a.layers;
}

// Overworld art is assembled at double native size, then sampled to 32 × 32.
// Walking frames are authored per layer so a follower never loses layer ownership.
export function buildFollowerSprite(id:Species, direction:'down'|'up'|'left'|'right', frame:0|1) {
  let layers;
  if(direction==='left'||direction==='right') {
    layers=buildSprite(id,2,false);
    return layers.map(l=>{
      const transform=(source:HTMLCanvasElement|undefined)=>{
        if(!source) return undefined;
        const out=document.createElement('canvas');out.width=out.height=64;
        const c=out.getContext('2d')!;c.imageSmoothingEnabled=false;
        if(direction==='left') {c.translate(64,0);c.scale(-1,1);}
        c.drawImage(source,0,0,64,32,0,0,64,32);
        c.drawImage(source,0,32,64,32,frame?2:0,32,64,32);
        return out;
      };
      return {...l,canvas:transform(l.canvas)!,alternate:transform(l.alternate),closed:transform(l.closed)};
    });
  }
  const a=new Assembly(), rear=direction==='up';
  const body=id==='kitsune'?C.red:id==='naga'||id==='kappa'||id==='qilin'?C.jade:C.flame;
  a.layer('tail','hang',.7,p=>{
    if(id==='kitsune') for(let i=0;i<5;i++) {
      const x=14+i*8;
      p.shape([[30,45],[x-4,35],[x-3,23],[x,18],[x+4,28],[x+4,37],[36,45]],C.red);
      p.shape([[x-3,27],[x-3,23],[x,18],[x+4,28],[x,30]],C.cream);
    } else if(id==='bennu'||id==='garuda') {
      for(let i=0;i<3;i++) p.shape([[27+i*4,40],[26+i*5,49],[23+i*6,59],[30+i*4,53],[36+i*3,42]],body);
    } else p.shape([[30,39],[21,43],[18,49],[25,52],[37,46]],C.jade);
  });
  a.layer('feet','breathe',0,p=>{
    for(let i=0;i<2;i++) {
      const x=22+i*13, y=frame?(i?53:57):(i?57:53);
      p.shape([[x,42],[x+7,42],[x+7,y-2],[x+9,y],[x-2,y],[x,y-5]],body);
    }
  });
  if(id==='garuda'||id==='bennu') for(let i=0;i<2;i++) a.layer('wing-'+i,'flap',i,p=>{
    const x=i?43:21, s=i?1:-1;
    p.shape([[x,35],[x+s*12,24],[x+s*17,22],[x+s*13,34],[x+s*8,40],[x,43]],body);
  });
  a.layer('body','breathe',.2,p=>{
    p.oval(32,39,13,14,body);
    if(!rear) p.oval(32,41,8,9,C.cream);
    else if(id==='kappa') {
      p.oval(32,38,12,13,C.gold);p.oval(32,38,10,11,C.leaf);
      p.line([[24,38],[32,32],[40,38],[32,45],[24,38]],C.ink[1]);
    }
  });
  a.layer('head','breathe',.2,p=>{
    p.oval(32,24,12,11,body);
    if(id==='kitsune'||id==='qilin') {
      p.shape([[21,20],[20,10],[25,13],[29,20]],id==='qilin'?C.gold:body);
      p.shape([[35,20],[40,11],[44,10],[43,20]],id==='qilin'?C.gold:body);
    }
    if(id==='garuda'||id==='bennu'||id==='naga') tuft(p,32,14,id==='bennu'?C.flame:C.gold);
    if(!rear) {
      p.oval(32,28,7,4,C.cream);
      if(id==='garuda'||id==='bennu'||id==='kappa') p.shape([[27,27],[32,25],[37,27],[33,31],[30,31]],C.gold);
    }
  });
  if(id==='kappa') a.layer('dish','flicker',.5,p=>{p.oval(32,14,8,3,C.gold);p.oval(32,13,6,2,C.water);});
  if(!rear) a.layer('eyes','blink',1,p=>{
    eye(p,27,23);eye(p,37,23);
  });
  return a.layers;
}
