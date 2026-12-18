import { spriteBase, loadSprite, renderPainted, pixelAudit, type PaintedSprite } from './painted';
import { buildSprite, species, type Species } from './sprites';
import { drawLayers } from './pixels';
import './pilot.css';
import { auditSprites } from './pixel-audit';
import records from './mythlings.json';

const strings={
  th:{studio:'สตูดิโอภาพ',pilot:'โครงการนำร่อง',title:'คิตสึเนะ',creature:'สัตว์ตำนาน', heads:'หัว', sub:'ศึกษาภาพวาดสู่พิกเซลแบบแยกชั้น',
    desc:'เปรียบเทียบภาพต้นฉบับ พิกเซล และการเคลื่อนไหวของทั้งสามร่าง',
    source:'ภาพต้นฉบับ',native:'พิกเซล · 1×',zoom:'พิกเซล · {scale}×',live:'ชั้นภาพเคลื่อนไหว',
    stage:'ร่าง',tails:'หาง',pause:'หยุด',play:'เล่น',wind:'แรงลม',evolve:'ดูวิวัฒนาการ',fallback:'ภาพสำรองจากโค้ด',legacy:'ห้องทดลองภาพเดิม',
    shared:'32 สีร่วม',integer:'พิกัดจำนวนเต็ม',loading:'กำลังโหลดภาพ…',error:'โหลดภาพไม่สำเร็จ',audit:'การวาดพิกเซล'},
  en:{studio:'Art studio',pilot:'Pilot study',title:'Kitsune',creature:'Mythling', heads:'heads', sub:'Painted to pixel study',
    desc:'Compare the painted source, indexed pixels and independent motion across three forms.',
    source:'Painted source',native:'Pixel · 1×',zoom:'Pixel · {scale}×',live:'Layered animation',
    stage:'Stage',tails:'tails',pause:'Pause',play:'Play',wind:'Wind',evolve:'Preview evolution',fallback:'Code fallback',legacy:'Code sprite lab',
    shared:'32 shared colors',integer:'Integer coordinates',loading:'Loading art…',error:'Art could not be loaded',audit:'Pixel blits'}
} as const;
type Lang=keyof typeof strings;
const params=new URLSearchParams(location.search);
const preferredZoom = params.get('zoom') === '3' ? 3 : 4;
const siteBase = import.meta.env.BASE_URL;

function fitZoom(size: number) {
  const width = document.documentElement.clientWidth;
  // At phone widths the enlarged panels span the row. On tablets they share it.
  const available = width <= 580 ? width - 52 : width <= 1320 ? (width - 102) / 2 : width;
  return Math.max(1, Math.min(preferredZoom, Math.floor(available / size)));
}
function updateZoom() {
  const size = sprites[0]?.meta.size ?? 96;
  const zoom = fitZoom(size);
  root.style.setProperty('--zoom', size * zoom + 'px');
  root.querySelectorAll('[data-zoom-label]').forEach(label => {
    label.textContent = strings[lang].zoom.replace('{scale}', String(zoom));
  });
}
function sizeCanvases() {
  const size = sprites[0]?.meta.size ?? 96;
  root.style.setProperty('--native', size + 'px');
  updateZoom();
  canvases.flat().forEach(canvas => { canvas.width = canvas.height = size; });
}
let lang:Lang=params.get('lang')==='en'?'en':'th', playing=true, fallback=false, strength=65;
let t=1.35,last=0,paintAt=0,evolution=-1;
if(params.has('capture')) playing=false;
let sprites:PaintedSprite[]=[];
let selected: Species = species.find(id=>id===params.get('mythling')) ?? 'kitsune';
const painted = new Map<Species, Promise<PaintedSprite[]>>();
function loadStages(id: Species, mode:'battle'|'follower'='battle') {
  return Promise.all([1,2,3].map(stage=>loadSprite(stage,mode,id)));
}
function getStages(id: Species) {
  let pending = painted.get(id);
  if (!pending) {
    pending = loadStages(id).catch(error => {painted.delete(id);throw error;});
    painted.set(id,pending);
  }
  return pending;
}
let legacy=legacyStages(selected);
function legacyStages(id:Species) {return [0,1,2].map(stage=>buildSprite(id,stage));}
const root=document.querySelector<HTMLDivElement>('#pilot')!;
const canvases:HTMLCanvasElement[][]=[];
function ui() {
  document.documentElement.lang=lang;
  const l=strings[lang];
  const current=records.find(record=>record.id===selected)!;
  const names=(id:string,label:string)=>id==='bennu' && lang==='en'?'Phoenix / Bennu':label;
  const count=selected==='kitsune'?[1,3,9]:selected==='naga'?[1,3,7]:undefined;
  root.innerHTML='<header><div class="head"><a class="brand" href="'+siteBase+'" aria-label="MYTHBOUND game">◆ <span>MYTHBOUND</span></a><div class="head-right"><span>'+l.studio+'</span><div class="langs"><button data-lang="th" class="'+(lang==='th'?'active':'')+'">ไทย</button><button data-lang="en" class="'+(lang==='en'?'active':'')+'">EN</button></div></div></div></header>'+
  '<main><section class="intro"><div class="kicker"><i></i> MYTHLING ART LAB <b>/</b> 001</div><div class="hero-line"><h1>'+names(selected,current.name[lang])+'</h1><span class="pill">'+l.pilot+'</span></div><h2>'+l.sub+'</h2><p>'+l.desc+'</p></section>'+
  '<section class="toolbar"><div class="tools-left"><label class="chooser">'+l.creature+' <select id="mythling">'+records.map(record=>'<option value="'+record.id+'" '+(record.id===selected?'selected':'')+'>'+names(record.id,record.name[lang])+'</option>').join('')+'</select></label><button id="play" class="action">'+(playing?'Ⅱ':'▶')+' '+(playing?l.pause:l.play)+'</button><button id="evolve" class="action">'+l.evolve+'</button>'+
  '<label class="wind">'+l.wind+' <strong id="value">'+strength+'%</strong><input type="range" min="0" max="100" id="wind" value="'+strength+'"></label></div>'+
  '<label class="toggle"><input id="fallback" type="checkbox" '+(fallback?'checked':'')+'> '+l.fallback+'</label></section>'+
  '<div class="studies">'+[1,2,3].map((stage,i)=>
    '<section class="study"><div class="study-title"><span class="num">0'+stage+'</span><h3>'+l.stage+' '+stage+'</h3>'+(count?'<span class="tail-count">'+count[i]+' '+(selected==='naga'?l.heads:l.tails)+'</span>':'')+'</div>'+
    '<div class="compare">'+
    '<div class="sample"><div class="sample-label">'+l.source+'</div><div class="well"><img src="'+spriteBase+selected+'/'+stage+'/source.png" alt="'+l.source+' '+stage+'"></div></div>'+
    '<div class="sample small"><div class="sample-label">'+l.native+'</div><div class="well"><canvas data-kind="native"></canvas></div></div>'+
    '<div class="sample enlarged"><div class="sample-label" data-zoom-label></div><div class="well"><canvas class="zoom" data-kind="zoom"></canvas></div></div>'+
    '<div class="sample enlarged"><div class="sample-label">'+l.live+' <i class="dot"></i></div><div class="well"><canvas class="zoom" data-kind="live"></canvas></div></div>'+
    '</div></section>'
  ).join('')+'</div><footer><span>MYTHBOUND / ART LAB · '+l.shared+' · '+l.integer+'</span><a href="'+siteBase+'legacy.html">'+l.legacy+' ↗</a><span id="audit"></span></footer></main>';
  document.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach(b=>b.onclick=()=>{lang=b.dataset.lang as Lang;ui();});
  document.querySelector<HTMLButtonElement>('#play')!.onclick=()=>{playing=!playing;ui();};
  document.querySelector<HTMLButtonElement>('#evolve')!.onclick=()=>{evolution=0;playing=true;ui();};
  document.querySelector<HTMLInputElement>('#wind')!.oninput=e=>{
    strength=Number((e.target as HTMLInputElement).value);
    document.querySelector('#value')!.textContent=strength+'%';
  };
  document.querySelector<HTMLInputElement>('#fallback')!.onchange=e=>{fallback=(e.target as HTMLInputElement).checked;paint();};
  document.querySelector<HTMLSelectElement>('#mythling')!.onchange = event => {
    const id = (event.target as HTMLSelectElement).value as Species;
    selected = id;
    const url = new URL(location.href);
    url.searchParams.set('mythling',id);
    history.replaceState(null,'',url);
    sprites = [];
    evolution = -1;
    legacy = legacyStages(id);
    ui();
    document.querySelector<HTMLSelectElement>('#mythling')!.focus();
    void refresh(id);
  };
  canvases.length=0;
  document.querySelectorAll('.study').forEach(s=>canvases.push(Array.from(s.querySelectorAll('canvas'))));
  sizeCanvases();
  paint();
}
function paint() {
  if(sprites.length!==3) return;
  canvases.forEach((group,i)=>{
    group.forEach((canvas,j)=>{
      const c=canvas.getContext('2d')!;c.imageSmoothingEnabled=false;
      if(j<2) renderPainted(c,sprites[i],0,0,false);
      else if(fallback) {
        c.clearRect(0,0,canvas.width,canvas.height);c.save();
        const offset = Math.floor((canvas.width - 64) / 2);
        c.translate(offset + 64,offset);c.scale(-1,1);
        drawLayers(c,legacy[i],0,0,t,0,strength/100);c.restore();
      } else if(i===2&&evolution>=0) {
        const step=Math.min(1,Math.floor((evolution%3)/3*16)/16);
        const stage=evolution<3?1:2;
        const next=stage,prev=next-1;
        renderPainted(c,sprites[next],t,strength/100,true,step,new Set(sprites[prev].meta.parts.map(p=>p.id)));
      } else renderPainted(c,sprites[i],t,strength/100);
    });
  });
  const audit=document.querySelector('#audit');
  if(audit) audit.textContent=strings[lang].audit+': '+pixelAudit.blits+' · '+pixelAudit.fractional+' '+(lang==='th'?'เศษพิกเซล':'fractional');
}
function loop(ms:number) {
  if(!last) last=ms;
  const dt=Math.min(.1,(ms-last)/1000);last=ms;
  if(playing) {
    t+=dt;
    if(evolution>=0) {evolution+=dt;if(evolution>=6) evolution=-1;}
    if(ms-paintAt>65) {paint();paintAt=ms;}
  }
  requestAnimationFrame(loop);
}
window.addEventListener('resize', updateZoom);
ui();
async function refresh(id:Species) {
  try {
    const loaded = await getStages(id);
    if (id !== selected) return;
    sprites=loaded;
    sizeCanvases();
    paint();
  } catch {
    if (id !== selected) return;
    const note=document.createElement('p');
    note.className='error';
    note.textContent=strings[lang].error;
    root.prepend(note);
  }
}

async function runAudit() {
  const atlases=await Promise.all(species.flatMap(id=>[getStages(id),loadStages(id,'follower')]));
  const report=auditSprites(atlases.flat());
  root.dataset.audit=JSON.stringify(report);
  const note=document.createElement('p');
  note.className='audit-report';
  note.textContent='Pixel audit: '+JSON.stringify(report);
  root.after(note);
}
void refresh(selected);
if(params.has('audit')) void runAudit().catch(error=>{root.dataset.auditError=String(error);});
requestAnimationFrame(loop);
