import './style.css';
import { buildFollowerSprite } from '../sprites';
import { drawLayers } from '../pixels';
import { loadSprite, pixelAudit, renderPainted, type PaintedSprite } from '../painted';
import { blocked, DIRECTION, HEIGHT, interaction, npcs, signs, SIZE, shrine, START, TILE,
  trees, villages, WIDTH, type Facing, type ObjectAt, type Point } from './map';
import { box, house, image, marker, person, pixelChecks, terrain, tree, tuft, water } from './art';

const root = document.querySelector<HTMLDivElement>('#game')!;
const base=import.meta.env.BASE_URL;
root.innerHTML=`
  <header class="bar"><span class="brand"><i></i>MYTHBOUND</span><a href="${base}artlab.html">ห้องภาพมิธลิง ↗</a></header>
  <main>
    <div class="title"><div><span class="region">หุบเขาแสงอรุณ</span><h1>หมู่บ้านวสันต์</h1></div>
      <div class="health" aria-live="polite"><span>พลัง</span><span class="hearts" id="hearts"></span></div>
    </div>
    <div class="play">
      <div class="viewport">
        <canvas id="world" width="480" height="320" aria-label="แผนที่หมู่บ้านวสันต์"></canvas>
        <div class="location"><i></i> หมู่บ้านวสันต์</div>
        <div id="dialogue" class="dialogue" role="status" hidden>
          <strong id="speaker"></strong><p id="line"></p><span id="dialog-hint"></span>
        </div>
      </div>
      <div class="controls">
        <div class="dpad" aria-label="ปุ่มเดิน">
          <button type="button" data-dir="up" aria-label="ขึ้น">▲</button>
          <button type="button" data-dir="left" aria-label="ซ้าย">◀</button>
          <i></i><button type="button" data-dir="right" aria-label="ขวา">▶</button>
          <button type="button" data-dir="down" aria-label="ลง">▼</button>
        </div>
        <div class="actions">
          <div><button type="button" id="cancel" aria-label="ย้อนกลับ">B</button><small>กลับ</small></div>
          <div><button type="button" id="confirm" aria-label="คุยหรือสำรวจ">A</button><small>สำรวจ</small></div>
        </div>
      </div>
    </div>
    <p class="keys">เดิน <kbd>↑</kbd><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd> หรือ WASD <span>·</span> คุยและสำรวจ <kbd>Z</kbd> <span>·</span> กลับ <kbd>X</kbd></p>
    <p class="touch-help">ใช้ปุ่มทิศทางเพื่อเดิน · หันหน้าแล้วแตะ A เพื่อคุย</p>
    <p id="audit" class="audit" hidden></p>
  </main>`;

const canvas=document.querySelector<HTMLCanvasElement>('#world')!;
const viewport=canvas.parentElement!;
const play=viewport.parentElement!;
const compactLandscape=matchMedia('(orientation: landscape) and (max-height: 480px)');
const c=canvas.getContext('2d',{alpha:false})!;
c.imageSmoothingEnabled=false;
const background=terrain();
const followerCanvas=document.createElement('canvas');
followerCanvas.width=followerCanvas.height=32;
const followerContext=followerCanvas.getContext('2d')!;
const fallbackCanvas=document.createElement('canvas');
fallbackCanvas.width=fallbackCanvas.height=64;
const fallbackContext=fallbackCanvas.getContext('2d')!;
const fallback=buildFollowerSprite('kitsune','right',0);
let painted:PaintedSprite|undefined;
void loadSprite(1,'follower').then(sprite=>{painted=sprite;}).catch(()=>{ /* Keep a local follower if the atlas fails. */ });

const player={tile:{...START},face:'up' as Facing};
const fox={tile:{x:START.x,y:START.y+1},face:'right' as Facing};
type Move={from:Point;to:Point;foxFrom:Point;foxTo:Point;started:number};
let move:Move|undefined;
const STEP_TIME=155;
const held=new Map<string,Facing>();
let dialogue:{target:ObjectAt;page:number}|undefined;
const dialogueBox=document.querySelector<HTMLDivElement>('#dialogue')!;
let hp=3;
const hearts=document.querySelector('#hearts')!;
function drawHealth(){
  hearts.textContent='♥'.repeat(hp)+'♡'.repeat(5-hp);
  hearts.setAttribute('aria-label',hp+' จาก 5');
}
drawHealth();

function closeDialogue(){
  dialogue=undefined;
  dialogueBox.hidden=true;
}
function showDialogue(){
  if(!dialogue)return;
  const {target,page}=dialogue;
  dialogueBox.hidden=false;
  document.querySelector('#speaker')!.textContent=target.name;
  document.querySelector('#line')!.textContent=target.lines[page];
  document.querySelector('#dialog-hint')!.textContent=page+1<target.lines.length?'A · ต่อไป':'A / B · ปิด';
}
function confirm(){
  if(dialogue){
    dialogue.page++;
    if(dialogue.page>=dialogue.target.lines.length)closeDialogue();
    else showDialogue();
    return;
  }
  if(move)return;
  const d=DIRECTION[player.face];
  const target=interaction(player.tile.x+d.x,player.tile.y+d.y);
  if(!target)return;
  if(target===shrine){hp=5;drawHealth();}
  held.clear();
  dialogue={target,page:0};
  showDialogue();
}

const keys:Record<string,Facing>={arrowup:'up',arrowdown:'down',arrowleft:'left',arrowright:'right',w:'up',s:'down',a:'left',d:'right'};
window.addEventListener('keydown',event=>{
  if(event.metaKey||event.ctrlKey||event.altKey)return;
  const key=event.key.toLowerCase();
  if(event.target instanceof HTMLElement&&event.target.closest('a,button')&&(key==='enter'||key===' '))return;
  if(keys[key]||['z','enter',' ','x','escape','backspace'].includes(key))event.preventDefault();
  if(keys[key]&&!dialogue&&!held.has(event.code))press(event.code,keys[key]);
  if(event.repeat)return;
  if(['z','enter',' '].includes(key))confirm();
  if(['x','escape','backspace'].includes(key))closeDialogue();
});
window.addEventListener('keyup',event=>held.delete(event.code));
window.addEventListener('blur',()=>held.clear());
document.addEventListener('visibilitychange',()=>{if(document.hidden)held.clear();});

document.querySelectorAll<HTMLButtonElement>('[data-dir]').forEach(button=>{
  const key='button-'+button.dataset.dir;
  const direction=button.dataset.dir as Facing;
  button.addEventListener('pointerdown',e=>{
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    if(!dialogue)press(String(e.pointerId),direction);
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])
    button.addEventListener(event,e=>held.delete(String((e as PointerEvent).pointerId)));
  button.addEventListener('keydown',e=>{
    if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!dialogue&&!held.has(key))press(key,direction);}
  });
  button.addEventListener('keyup',()=>held.delete(key));
  button.addEventListener('blur',()=>held.delete(key));
});
document.querySelector('#confirm')!.addEventListener('click',confirm);
document.querySelector('#cancel')!.addEventListener('click',closeDialogue);

function press(id:string,direction:Facing){
  held.set(id,direction);
  if(!move)tryStep(performance.now(),direction);
}
function tryStep(now:number,dir:Facing){
  player.face=dir;
  const d=DIRECTION[dir],to={x:player.tile.x+d.x,y:player.tile.y+d.y};
  if(blocked(to.x,to.y))return;
  const foxTo=player.tile;
  const fx=foxTo.x-fox.tile.x,fy=foxTo.y-fox.tile.y;
  if(fx||fy)fox.face=fx<0?'left':fx>0?'right':fy<0?'up':'down';
  move={from:player.tile,to,foxFrom:fox.tile,foxTo,started:now};
}
function worldPosition(from:Point,to:Point,f:number):Point{
  return {x:from.x*TILE+8+Math.round((to.x-from.x)*TILE*f),y:from.y*TILE+12+Math.round((to.y-from.y)*TILE*f)};
}
function inView(x:number,y:number,camera:Point,margin=42){
  return x>=camera.x-margin&&x<=camera.x+SIZE.x+margin&&y>=camera.y-margin&&y<=camera.y+SIZE.y+margin;
}
function draw(now:number,hero:Point,companion:Point,walk:number){
  const screenX=Math.max(0,Math.min(WIDTH*TILE-SIZE.x,hero.x-SIZE.x/2));
  const screenY=Math.max(0,Math.min(HEIGHT*TILE-SIZE.y,hero.y-SIZE.y/2-24));
  const camera={x:screenX,y:screenY};
  const t=now/1000;
  image(c,background,screenX,screenY,SIZE.x,SIZE.y,0,0,SIZE.x,SIZE.y);
  c.save();
  c.translate(-screenX,-screenY);
  water(c,t);
  for(let x=10;x<=40;x++)for(let y=10;y<28;y++){
    if((17*x+13*y)%15===0&&!blocked(x,y)&&!interaction(x,y))
      tuft(c,x*TILE+2,y*TILE+6,t);
  }
  const drawables: {y:number;paint:()=>void}[]=[];
  for(const h of villages)drawables.push({y:(h.y+h.h)*TILE,paint:()=>house(c,h)});
  for(const o of [...signs,shrine])drawables.push({y:o.y*TILE+14,paint:()=>marker(c,o.x*TILE,o.y*TILE,o===shrine,t)});
  for(const npc of npcs)drawables.push({y:npc.y*TILE+12,paint:()=>person(c,npc.x*TILE+8,npc.y*TILE+12,'down',0,npc.tone)});
  for(const o of trees)if(inView(o.x*TILE,o.y*TILE,camera))
    drawables.push({y:o.y*TILE+14,paint:()=>tree(c,o.x*TILE,o.y*TILE,t)});
  drawables.push({y:companion.y,paint:()=>{
    box(c,'#718b51',companion.x-6,companion.y,14,2);
    if(painted)renderPainted(followerContext,painted,t,.8);
    else{
      followerContext.clearRect(0,0,32,32);
      fallbackContext.clearRect(0,0,64,64);
      drawLayers(fallbackContext,fallback,0,0,t,companion.x,.8);
      followerContext.imageSmoothingEnabled=false;
      image(followerContext,fallbackCanvas,0,0,64,64,0,0,32,32);
    }
    c.save();
    if(fox.face==='right'){c.translate(companion.x+16,companion.y-27);c.scale(-1,1);image(c,followerCanvas,0,0);}
    else image(c,followerCanvas,companion.x-16,companion.y-27);
    c.restore();
  }});
  drawables.push({y:hero.y,paint:()=>person(c,hero.x,hero.y,player.face,walk)});
  drawables.sort((a,b)=>a.y-b.y).forEach(o=>o.paint());
  c.restore();
}

const params=new URLSearchParams(location.search);
const auditEnabled=params.has('audit');
const auditNote=document.querySelector<HTMLParagraphElement>('#audit')!;
let frames=0,partialAlpha=0;
function frame(now:number){
  if(move&&now-move.started>=STEP_TIME){
    player.tile=move.to;fox.tile=move.foxTo;move=undefined;
  }
  if(!move&&!dialogue){
    const dir=[...held.values()].at(-1);
    if(dir)tryStep(now,dir);
  }
  const phase=move?Math.max(0,Math.min(1,(now-move.started)/STEP_TIME)):0;
  const hero=move?worldPosition(move.from,move.to,phase):worldPosition(player.tile,player.tile,0);
  const companion=move?worldPosition(move.foxFrom,move.foxTo,phase):worldPosition(fox.tile,fox.tile,0);
  draw(params.has('capture')?1300:now,hero,companion,move?phase<.5?1:2:0);
  if(auditEnabled) root.dataset.position=JSON.stringify({player:player.tile,fox:fox.tile,facing:player.face,moving:!!move});
  if(auditEnabled&&painted&&frames<90){
    const data=followerContext.getImageData(0,0,32,32).data;
    for(let i=3;i<data.length;i+=4)if(data[i]!==0&&data[i]!==255)partialAlpha++;
    frames++;
    if(frames===90){
      const report={frames,fractional:pixelChecks.fractional+pixelAudit.fractional,partialAlpha};
      root.dataset.audit=JSON.stringify(report);
      auditNote.hidden=false;
      auditNote.textContent=JSON.stringify(report);
    }
  }
  requestAnimationFrame(frame);
}
function fit(){
  const available=play.clientWidth-(compactLandscape.matches?151:0);
  const fitted=Math.max(1,Math.floor(available/SIZE.x));
  const preferred=Number(params.get('scale'));
  const scale=preferred>0&&Number.isInteger(preferred)?Math.min(preferred,fitted):fitted;
  const visible=Math.min(available,SIZE.x*scale);
  viewport.style.width=visible+'px';
  canvas.style.width=SIZE.x*scale+'px';
  canvas.style.height=SIZE.y*scale+'px';
  canvas.style.marginLeft=Math.floor((visible-SIZE.x*scale)/2)+'px';
  viewport.style.height=SIZE.y*scale+'px';
}
new ResizeObserver(fit).observe(play);
compactLandscape.addEventListener('change',fit);
fit();
requestAnimationFrame(frame);
root.dataset.ready='true';
