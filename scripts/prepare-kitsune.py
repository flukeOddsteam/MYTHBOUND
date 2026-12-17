"""Prepare the pilot's aligned source parts and editable flat masks.
Requires Pillow. Coordinates below are traced in a 1280-unit reference space.
The generated references remain untouched. Re-running replaces prepared files.
"""
from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path
import json, colorsys

ROOT=Path(__file__).resolve().parents[1]
S=1024
def pts(p): return [(round(x*S/1280),round(y*S/1280)) for x,y in p]
def poly(points):
    im=Image.new('L',(S,S));ImageDraw.Draw(im).polygon(pts(points),fill=255);return im
def cut(im,mask):
    return Image.composite(im,Image.new('RGBA',im.size),mask)
def flatmask(parts):
    out=Image.new('RGB',(S,S));draw=ImageDraw.Draw(out)
    for i,(name,im,recipe) in enumerate(parts):
        color=tuple(round(v*255) for v in colorsys.hsv_to_rgb((i*.61803398875)%1,.74,.95))
        out.paste(color,(0,0),im.getchannel('A').point(lambda a:255 if a>=128 else 0))
    return out
def save(stage):
    src=Image.open(ROOT/f'art/source/kitsune/reference/kitsune-{stage}.png').convert('RGBA').resize((S,S),Image.Resampling.LANCZOS)
    original=src.copy()
    def component(im,seed):
        binary=im.getchannel('A').point(lambda v:255 if v>=32 else 0)
        ImageDraw.floodfill(binary,pts([seed])[0],128)
        chosen=binary.point(lambda v:255 if v==128 else 0).filter(ImageFilter.MaxFilter(7))
        return cut(im,chosen)
    # Keep the connected fox painting; detached effects are separate assets.
    src=component(src,(320,520))
    # Each boundary runs from the fan root to a valley between two tail tips.
    root=(635,649)
    if stage==1:
        boundaries=[]
        tail_area=[root,(695,628),(755,550),(875,390),(1110,230),(1280,230),(1280,850),(880,850),(730,795)]
    elif stage==2:
        boundaries=[
          [root,(650,540),(690,405),(780,280),(890,213),(1280,175)],
          [root,(735,600),(810,532),(940,467),(1070,457),(1280,420)]]
        tail_area=[root,(586,565),(565,420),(570,100),(1280,80),(1280,1040),(830,1040),(735,850)]
    else:
        boundaries=[
          [root,(604,490),(620,354),(688,248),(784,173),(850,135),(1280,80)],
          [root,(685,485),(743,383),(831,310),(911,246),(954,198),(1280,160)],
          [root,(745,510),(821,434),(925,376),(1018,326),(1060,278),(1280,250)],
          [root,(780,558),(875,507),(978,467),(1090,449),(1150,410),(1280,400)],
          [root,(790,614),(915,595),(1025,584),(1142,567),(1200,535),(1280,535)],
          [root,(792,661),(918,674),(1037,691),(1158,678),(1200,650),(1280,650)],
          [root,(775,710),(880,754),(995,799),(1114,822),(1184,793),(1280,780)],
        ]
        tail_area=[root,(550,540),(530,410),(550,275),(620,110),(700,10),(1280,10),(1280,1140),(850,1140),(720,875)]
    area=poly(tail_area)
    tail_count={1:1,2:3,3:8}[stage]
    # Regions are ordered from uppermost tail to lowest.
    if stage==1: regions=[area]
    else:
        edge1=[root,(550,500),(530,350),(550,0),(1280,0)]
        edge2=[root,(775,820),(900,1060),(1280,1150)]
        edges=[edge1]+boundaries+[edge2]
        regions=[]
        for i in range(len(edges)-1):
            regions.append(poly(edges[i]+list(reversed(edges[i+1][1:]))))
    # Head includes the ruff, with the body and accessories behind it.
    head=poly([(100,0),(600,0),(592,155),(567,300),(535,392),(495,438),
      (514,454),(475,478),(509,493),(478,522),(498,547),(460,570),
      (470,610),(405,633),(340,663),(275,680),(195,659),(123,635),(94,590),(97,490)])
    eyes=poly([(154,341),(184,338),(196,355),(197,386),(171,391),(154,383)])
    eyes2=poly([(230,399),(248,370),(268,354),(302,343),(342,348),(385,349),
                (372,371),(349,389),(318,405),(277,408),(244,404)])
    eyes=Image.frombytes('L',(S,S),bytes(max(a,b) for a,b in zip(eyes.tobytes(),eyes2.tobytes())))
    # Tails are behind the body/head; assign only visible pixels.
    label=Image.new('L',(S,S),1)
    for i,reg in enumerate(regions):
        mask=Image.frombytes('L',(S,S),bytes(min(a,b) for a,b in zip(reg.tobytes(),area.tobytes())))
        label.paste(10+i,(0,0),mask)
    body=poly([(105,590),(250,550),(420,550),(495,565),(555,600),(630,618),(696,643),
      (727,694),(770,774),(791,866),(785,957),(801,1200),(70,1220)])
    label.paste(1,(0,0),body)
    label.paste(2,(0,0),head)
    label.paste(3,(0,0),eyes)
    def select(n):
        return label.point(lambda v:255 if v==n else 0)
    parts=[]
    # Tail 9 is a hand arranged additional painted tail, tucked behind the fan.
    if stage==3:
        lastpart=cut(src,select(17))
        pivot=pts([root])[0]
        extra=lastpart.rotate(-23,Image.Resampling.BICUBIC,center=pivot)
        # Keep only the newly exposed area behind the original painting.
        exposed=Image.eval(src.getchannel('A'),lambda a:255 if a<24 else 0)
        extra=cut(extra,exposed)
        parts.append(('tail-09',extra,{'motion':'sway','pivot':pivot,'amp':2,'speed':1.3,'phase':1.6}))
    for i in reversed(range(tail_count)):
        parts.append((f'tail-{i+1:02}',cut(src,select(10+i)),
          {'motion':'sway','pivot':pts([root])[0],'amp':2,'speed':1.3,'phase':i*.55}))
    parts.append(('body',cut(src,select(1)),{'motion':'bob','pivot':pts([(500,850)])[0],'amp':1,'speed':1.1,'phase':0}))
    parts.append(('head',cut(src,select(2)),{'motion':'bob','pivot':pts([(340,510)])[0],'amp':1,'speed':1.1,'phase':0}))
    openeye=cut(src,select(3))
    parts.append(('eyes-open',openeye,{'motion':'blink','pivot':(199,280),'face':{'farEye':(131,279),'nose':(113,317),'cheek':(243,328)},'amp':1,'speed':.22,'phase':0,'alternate':'eyes-closed'}))
    # Closed eye painting covers the same footprint as the open eye layer.
    closed=Image.new('RGBA',(S,S))
    cd=ImageDraw.Draw(closed)
    for region in [[(154,341),(184,338),(196,355),(197,386),(171,391),(154,383)],
      [(230,399),(248,370),(268,354),(302,343),(342,348),(385,349),(372,371),(349,389),(318,405),(277,408),(244,404)]]:
        cd.polygon(pts(region),fill=(246,218,195,255))
    cd.line(pts([(158,370),(170,380),(184,381),(193,372)]),fill=(70,35,53,255),width=4,joint='curve')
    cd.line(pts([(240,391),(263,396),(292,398),(322,391),(350,378),(376,357)]),fill=(70,35,53,255),width=6,joint='curve')
    closed=cut(cut(closed,select(3)),src.getchannel('A').point(lambda a:255 if a>64 else 0))
    effects=[]
    if stage==3:
        # Reuse the painted teal wisp from the first reference for three independent orbs.
        ref=Image.open(ROOT/'art/source/kitsune/reference/kitsune-1.png').convert('RGBA').resize((S,S),Image.Resampling.LANCZOS)
        binary=ref.getchannel('A').point(lambda v:255 if v>=32 else 0)
        ImageDraw.floodfill(binary,pts([(90,290)])[0],128)
        wisp=cut(ref,binary.point(lambda v:255 if v==128 else 0).filter(ImageFilter.MaxFilter(7)))
        bbox=wisp.getbbox(); wisp=wisp.crop(bbox)
        for i,(x,y) in enumerate([(20,155),(16,470),(30,720)]):
            orb=wisp.resize((52,83),Image.Resampling.LANCZOS)
            layer=Image.new('RGBA',(S,S));layer.alpha_composite(orb,(round(x*.8),round(y*.8)))
            aura=Image.new('RGBA',(S,S),(55,200,225,0))
            aura.putalpha(layer.getchannel('A').filter(ImageFilter.GaussianBlur(7)).point(lambda v:min(110,v)))
            effects.append((f'aura-{i+1}',aura,{'motion':'flicker','pivot':(round(x*.8+26),round(y*.8+40)),'amp':1,'speed':5,'phase':i}))
            effects.append((f'foxfire-{i+1}',layer,{'motion':'orbit','pivot':(round(x*.8+26),round(y*.8+40)),'amp':2,'speed':1.8,'phase':i*2.1,'flickerHz':8}))
    parts=parts[:-(3)]+effects+parts[-3:]
    folder=ROOT/f'art/source/kitsune/{stage}';folder.mkdir(parents=True,exist_ok=True)
    composite=Image.new('RGBA',(S,S))
    manifest={'species':'kitsune','stage':stage,'canvas':S,'parts':[]}
    for order,(name,im,recipe) in enumerate(parts):
        im.save(folder/f'{name}.png')
        composite=Image.alpha_composite(composite,im)
        color=tuple(round(v*255) for v in colorsys.hsv_to_rgb((order*.61803398875)%1,.74,.95))
        manifest['parts'].append({'id':name,'file':f'{name}.png','order':order,'maskColor':list(color),**recipe})
    closed.save(folder/'eyes-closed.png')
    composite.save(folder/'full.png')
    flatmask(parts).save(folder/'mask.png')
    (folder/'parts.json').write_text(json.dumps(manifest,indent=2)+'\n')
for stage in (1,2,3): save(stage)
