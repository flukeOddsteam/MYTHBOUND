export const TILE = 16;
export const WIDTH = 44;
export const HEIGHT = 33;
export type Point = { x:number; y:number };
export type Facing = 'up'|'down'|'left'|'right';
export const DIRECTION: Record<Facing,Point> = {up:{x:0,y:-1}, down:{x:0,y:1}, left:{x:-1,y:0}, right:{x:1,y:0}};
export const START = {x:23,y:20};
export const SIZE = {x:480,y:320};
export const villages = [
  {x:13,y:12,w:6,h:4,roof:'red', door:15,name:'บ้านช่างไม้',lines:['มีเสียงเลื่อยดังแว่วมาจากข้างใน','วันนี้ช่างไม้กำลังซ่อมสะพานอยู่']},
  {x:22,y:12,w:6,h:4,roof:'blue',door:24,name:'บ้านริมบึง',lines:['บ้านหลังนี้มองเห็นผิวน้ำยามเช้า','มีกลิ่นชาข้าวคั่วลอยออกมาจากหน้าต่าง']},
  {x:14,y:21,w:5,h:4,roof:'gold',door:16,name:'บ้านคนเฝ้าบึง',lines:['มีโคมดวงเล็กแขวนอยู่ที่หน้าประตู','คนเฝ้าบึงออกมาดูใบบัวทุกเย็น']},
] as const;
export const shrine={x:25,y:24,name:'ศาลวสันต์',lines:['คุณและคิตสึเนะพักใต้แสงโคม','พลังของทั้งคู่ฟื้นเต็มแล้ว']};
export interface ObjectAt extends Point {name:string;lines:string[]}
export const signs:ObjectAt[]=[
  {x:22,y:20,name:'ป้ายหมู่บ้าน',lines:['หมู่บ้านวสันต์','ตะวันออกคือบึงบัว · ทิศใต้คือศาลวสันต์']},
  {x:22,y:7,name:'ป้ายเส้นทางเหนือ',lines:['ทางเหนือ · เส้นทางที่ 1','ประตูปิดชั่วคราว กรุณาสอบถามยาม']},
];
export const npcs=[
  {x:20,y:8,name:'ยามอรุณ',tone:2,lines:['ทางเหนือยังปิดอยู่ ข้าจะเปิดเมื่อเส้นทางปลอดภัย','ระหว่างนี้ลองพาคิตสึเนะเดินเล่นในหมู่บ้านสิ']},
  {x:18,y:18,name:'ป้ามะลิ',tone:1,lines:['ยินดีต้อนรับสู่หมู่บ้านวสันต์จ้ะ','พาคิตสึเนะไปพักที่ศาลทางใต้นะ']},
  {x:28,y:21,name:'ข้าวหอม',tone:3,lines:['เห็นใบบัวไหวไหม ลมแผ่ว ๆ กำลังพัดจากบึง','ยืนนิ่งสักครู่จะเห็นแสงกระทบผิวน้ำด้วย']},
];
export const pond={x:30*16,y:11*16,w:10*16,h:10*16};
export function pondInset(row:number) {
  if(row<0||row>=pond.h)return pond.w;
  const edge=Math.min(row,pond.h-1-row);
  return edge<3?30:edge<9?21:edge<17?12:edge<25?5:0;
}
export function isPond(x:number,y:number,margin=0) {
  const row=y-pond.y;
  const inset=pondInset(row);
  return row>=0&&row<pond.h&&x>=pond.x+inset-margin&&x<pond.x+pond.w-inset+margin;
}
export const trees:Point[]=[];
for(let y=2;y<HEIGHT-1;y+=3)for(let x=2;x<WIDTH-1;x+=3) {
  if(x<=8||x>=41||y<=5||y>=29) {
    if(y<=8 && x>=17 && x<=24)continue;
    trees.push({x:x+((x*y)%2),y});
  }
}
trees.push({x:11,y:12},{x:10,y:17},{x:12,y:23},{x:19,y:11},{x:25,y:10},{x:29,y:11},{x:33,y:10},{x:36,y:10},{x:39,y:11},{x:40,y:22},{x:34,y:25},{x:30,y:27},{x:12,y:27});
const ledges=[{y:9,ends:[[8,17],[24,43]]},{y:27,ends:[[8,12],[31,43]]}];
export function isLedge(x:number,y:number){return ledges.some(row=>row.y===y&&row.ends.some(([a,b])=>x>=a&&x<=b));}
export function isPath(x:number,y:number) {
  return (x>=19&&x<=21&&y>=7&&y<=26)||(y>=17&&y<=19&&x>=11&&x<=29)
    ||(x>=14&&x<=16&&y>=16&&y<=18)||(x>=24&&x<=25&&y>=16&&y<=19)
    ||(x>=15&&x<=17&&y>=19&&y<=20)||(x>=21&&x<=27&&y>=24&&y<=25)
    ||(x>=25&&x<=29&&y>=19&&y<=23);
}
export function blocked(x:number,y:number) {
  if(x<=0||y<=0||x>=WIDTH-1||y>=HEIGHT-1||y<=7)return true;
  if(isLedge(x,y)||isPond(x*16+8,y*16+8,3))return true;
  if(villages.some(h=>x>=h.x&&x<h.x+h.w&&y>=h.y-1&&y<h.y+h.h))return true;
  if(trees.some(t=>t.y===y&&t.x===x))return true;
  return [shrine,...signs,...npcs].some(o=>o.x===x&&o.y===y);
}
export function interaction(x:number,y:number):ObjectAt|undefined {
  return [shrine,...signs,...npcs,...villages.map(h=>({x:h.door,y:h.y+h.h-1,name:h.name,lines:[...h.lines]}))]
    .find(o=>o.x===x&&o.y===y);
}
