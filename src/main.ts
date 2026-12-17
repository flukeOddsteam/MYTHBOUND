import './style.css';
import { buildSprite, buildFollowerSprite, species, type Species } from './sprites';
import { paintStage, W, H, type View, type Direction } from './stage';
import { locales, type Locale } from './locales';
import records from './mythlings.json';

const params=new URLSearchParams(location.search);
const capture=Number(params.get('capture'));
let lang:Locale=params.get('lang')==='en'?'en':'th';
let scale=([1,2,3].includes(capture)?capture:2);
let view:View='front',direction:Direction='down',form=2,strength=65,playing=!capture;
let elapsed=0,last=0;
let effectiveScale=scale;
function fitScale() {return Math.max(1,Math.min(scale,Math.floor((window.innerWidth-48)/W)));}
const cache=new Map<string,ReturnType<typeof buildSprite>>();
function layers(id:Species) {
  const back=view==='back';
  const walking=view==='follower';
  const step=(Math.floor(elapsed*4)%2) as 0|1;
  const key=id+':'+form+':'+back+':'+(walking?direction+step:'');
  let value=cache.get(key);
  if(!value) {
    value=walking?buildFollowerSprite(id,direction,step):buildSprite(id,form,back);
    cache.set(key,value);
  }
  return value;
}
const app=document.querySelector<HTMLDivElement>('#app')!;
document.body.classList.toggle('capture',!!capture);
const typeClass=(type:string)=>'type-'+type;
function typeLabel(type:string) {
  const l=locales[lang]; return type==='wind'?l.windType:(l as unknown as Record<string,string>)[type];
}
function emblem() {
  const c=document.createElement('canvas');c.width=c.height=24;c.className='emblem';
  const g=c.getContext('2d')!;
  const px=(x:number,y:number,col:string,w=1,h=1)=>{g.fillStyle=col;g.fillRect(x,y,w,h);};
  const gold='#edc680',jade='#71cbb0';
  for(let i=0;i<7;i++) {px(11-i,2+i,gold);px(12+i,2+i,gold);px(5+i,9+i,gold);px(18-i,9+i,gold);}
  px(11,7,jade,2,10);px(8,11,jade,8,2);px(10,10,jade,4,4);
  px(11,10,'#e5f7d6',2,2);px(10,20,gold,4,1);px(11,22,gold,2,1);
  return c;
}
function option(value:string,label:string,selected:string) {
  return '<option value="'+value+'" '+(value===selected?'selected':'')+'>'+label+'</option>';
}
function render() {
  document.documentElement.lang=lang;
  const l=locales[lang];
  effectiveScale=fitScale();
  const cardWidth=Math.max(190,W*effectiveScale+18);
  app.innerHTML='<header class="top"><div class="top-inner"><div class="brand"><span id="mark"></span><span>MYTHBOUND</span></div><div class="top-right"><span class="studio-label">'+l.studio+'</span><div class="language"><button data-lang="th" class="'+(lang==='th'?'selected':'')+'">ไทย</button><button data-lang="en" class="'+(lang==='en'?'selected':'')+'">EN</button></div></div></div></header>'+
  '<main style="--stage-width:'+(W*effectiveScale)+'px;--stage-height:'+(H*effectiveScale)+'px;--card-width:'+cardWidth+'px;--content-width:'+(cardWidth*3+60)+'px">'+
  '<section class="hero"><div class="eyebrow"><span class="rule"></span> FIELD STUDIO <b>/</b> 01</div><h1>'+l.title+'</h1><p>'+l.subtitle+'</p></section>'+
  '<section class="lab"><div class="lab-title"><div><span class="section-index">01</span><h2>'+l.section+'</h2></div><button class="live" id="play" aria-label="'+(playing?l.pause:l.play)+'"><span class="status '+(playing?'on':'')+'"></span>'+(playing?l.live:l.paused)+' <span class="play-icon">'+(playing?'Ⅱ':'▶')+'</span></button></div>'+
  '<div class="controls">'+
  '<label>'+l.view+'<select id="view">'+(['front','back','follower','icon'] as View[]).map(v=>option(v,l[v],view)).join('')+'</select></label>'+
  '<label>'+l.form+'<select id="form">'+[0,1,2].map(v=>option(String(v),String(v+1).padStart(2,'0'),String(form))).join('')+'</select></label>'+
  '<label>'+l.scale+'<select id="scale">'+[1,2,3].map(v=>option(String(v),v+'×',String(scale))).join('')+'</select></label>'+
  '<label class="wind">'+l.wind+' <span id="wind-value">'+strength+'%</span><input id="wind" type="range" min="0" max="100" value="'+strength+'"></label>'+
  (view==='follower'?'<label>'+l.direction+'<select id="direction">'+(['down','up','left','right'] as Direction[]).map(v=>option(v,l[v],direction)).join('')+'</select></label>':'')+
  '</div><div class="grid">'+records.map((r,i)=>
    '<article class="card"><div class="stage-wrap"><canvas class="stage" width="'+W+'" height="'+H+'" aria-label="'+r.name[lang]+'"></canvas><span class="stage-number">'+String(i+1).padStart(2,'0')+'</span></div>'+
    '<div class="card-info"><div class="name-row"><div><h3>'+r.name[lang]+'</h3><div class="origin">'+r.origin[lang]+'</div></div><button class="inspect" data-id="'+r.id+'" aria-label="'+r.name[lang]+'">↗</button></div>'+
    '<div class="tags">'+r.types.map(t=>'<span class="tag '+typeClass(t)+'"><i></i>'+typeLabel(t)+'</span>').join('')+'</div></div></article>'
  ).join('')+'</div></section><footer><span>MYTHBOUND <b> / </b> STUDIO</span><span>'+l.footer+'</span></footer></main><dialog id="detail"></dialog>';
  document.querySelector('#mark')!.append(emblem());
  document.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach(b=>b.onclick=()=>{lang=b.dataset.lang as Locale;render();});
  document.querySelector<HTMLButtonElement>('#play')!.onclick=()=>{playing=!playing;render();};
  const bind=(id:string,fn:(v:string)=>void)=>{
    const el=document.querySelector<HTMLSelectElement>('#'+id);
    if(el) el.onchange=()=>{fn(el.value);render();};
  };
  bind('view',v=>view=v as View);bind('form',v=>form=Number(v));bind('scale',v=>scale=Number(v));bind('direction',v=>direction=v as Direction);
  document.querySelector<HTMLInputElement>('#wind')!.oninput=e=>{
    strength=Number((e.target as HTMLInputElement).value);
    document.querySelector('#wind-value')!.textContent=strength+'%';
  };
  document.querySelectorAll<HTMLButtonElement>('[data-id]').forEach(b=>b.onclick=()=>showDetail(b.dataset.id as Species));
  frame();
}
function showDetail(id:Species) {
  const r=records.find(r=>r.id===id)!;
  const d=document.querySelector<HTMLDialogElement>('#detail')!;
  d.innerHTML='<button class="close" aria-label="Close">×</button><div class="eyebrow">MYTHLING / '+String(species.indexOf(id)+1).padStart(2,'0')+'</div><h2>'+r.name[lang]+'</h2><p>'+r.entry[lang]+'</p><div class="origin">'+locales[lang].layers+' · '+layers(id).length+'</div><div class="layer-list">'+layers(id).map(l=>'<span>'+l.id+' <b>'+l.motion+'</b></span>').join('')+'</div>';
  d.querySelector<HTMLButtonElement>('.close')!.onclick=()=>d.close();d.showModal();
}
let canvases:HTMLCanvasElement[]=[];
function frame() {
  canvases=Array.from(document.querySelectorAll<HTMLCanvasElement>('canvas.stage'));
  canvases.forEach((c,i)=>paintStage(c,species[i],layers(species[i]),elapsed,strength/100,view,direction));
}
let lastPaint=-1;
function loop(ms:number) {
  if(!last) last=ms;
  const dt=Math.min(.1,(ms-last)/1000);last=ms;
  if(playing) {
    elapsed+=dt;
    if(ms-lastPaint>65) {frame();lastPaint=ms;}
  }
  requestAnimationFrame(loop);
}
// Capture mode uses a fixed wind phase for reproducible screenshots.
if(capture) elapsed=1.35;
render();requestAnimationFrame(loop);

window.addEventListener('resize',()=>{if(fitScale()!==effectiveScale) render();});
