import { renderPainted, pixelAudit, type PaintedSprite } from './painted';

// Optional review audit: sample both atlas sizes through several wind cycles.
export function auditSprites(sprites:PaintedSprite[]) {
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d',{willReadFrequently:true})!;
  let frames=0,partialAlpha=0,nonPalette=0,empty=0;
  for(const sprite of sprites) {
    const n=sprite.meta.size;canvas.width=canvas.height=n;
    const palette=new Set(sprite.meta.palette.map(rgb=>rgb.join(',')));
    for(let frame=0;frame<90;frame++) {
      renderPainted(c,sprite,frame/15,1,true);
      const d=c.getImageData(0,0,n,n).data;let opaque=0;
      for(let i=0;i<d.length;i+=4) {
        if(d[i+3]!==0&&d[i+3]!==255) partialAlpha++;
        if(d[i+3]) {
          opaque++;
          if(!palette.has([d[i],d[i+1],d[i+2]].join(','))) nonPalette++;
        }
      }
      if(!opaque) empty++;
      frames++;
    }
  }
  return {frames,blits:pixelAudit.blits,fractional:pixelAudit.fractional,partialAlpha,nonPalette,empty};
}
