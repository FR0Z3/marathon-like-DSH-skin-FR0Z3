"""Draw the original return title cards and the generic v2 return study.
Run with Pillow on Windows. The source is intentionally faction-neutral: any contract
can pass through LNK_RESTORE and WELCOME HOME, USER before the custom HOME surface.
"""
from pathlib import Path
from functools import lru_cache
import os
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parents[1] / 'docs' / 'showcase'
W,H = 800,360
C = W//4
INK = '#101316'
PAPER = '#EEF0E6'
BLUE = '#1837EC'
MINT = '#55F077'
LIME = '#C5FA31'
PAIRS = [(BLUE,PAPER),(MINT,INK),('#061026',MINT),(BLUE,MINT)]
FONT = Path(os.environ['WINDIR']) / 'Fonts'
@lru_cache(None)
def font(px,face):
    return ImageFont.truetype(str(FONT / face),px)

def text(d,xy,label,px,color,face='consolab.ttf',anchor='lm'):
    d.text(xy,label,fill=color,font=font(px,face),anchor=anchor)

def cross(d,x,y,ink,k=5):
    d.line((x-k,y,x+k,y),ink,2); d.line((x,y-k,x,y+k),ink,2)

def bar(d,x,y,ink):
    for j in [0,3,5,10,12,15,20,21,26,29,32,37,40,46,48,50,56,58,63,68,70]:
        d.line((x+j,y,x+j,y+15),ink,1+j%3)

def plate(i,home=False):
    bg,fg = (PAPER,INK) if home else PAIRS[i]
    im = Image.new('RGB',(C,H),bg); d=ImageDraw.Draw(im)
    if home:
        for y in range(26,H,28):
            for x in range(14,C,28):d.point((x,y),'#A4AA99')
        d.rectangle((0,0,C,49),INK); d.rectangle((0,309,C,359),INK)
        d.rectangle((0,285,C,308),LIME)
        d.line((0,50,0,284),'#B8BCAF',1)
    elif i==0:
        for y in range(60,280,7):d.line((10,y,190,y),'#2E4EF3')
    elif i==1:
        for x in range(-218,200,10):d.line((x,284,x+220,64),'#42D967',3)
    elif i==2:
        for y in range(64,284,8):
            for x in range(5,C,8):d.rectangle((x,y,x+1,y+1),'#1B4350')
    else:
        for r in range(18,140,9):d.ellipse((100-r,173-r,100+r,173+r),outline='#4260FB',width=2)
    head=LIME if home else fg
    cross(d,19,24,head)
    text(d,(35,24),('LOCAL','USER','FIELD','READY')[i] if home else ('LINK','NODE','CODE','EXIT')[i],14,head)
    text(d,(183,24),'0'+str(i+1),14,head,anchor='rm')
    d.line((14,49,C-14,49),fg,1)
    d.line((14,284,C-14,284),fg,1)
    for x in (14,185):
        for y in (66,265):
            d.line((x,y,x+(9 if x<100 else -9),y),fg,2);d.line((x,y,x,y+(9 if y<100 else -9)),fg,2)
    if home:
        for j in range(0,200,10):d.line((j,286,j,291 if j%50 else 300),INK,1)
    if i==0:bar(d,15,325,head)
    if i==1:text(d,(100,333),'00  /  CUSTOM' if home else '02  /  LINK',14,head,anchor='mm')
    if i==2:
        for j in range(9):d.rectangle((38+j*14,327,47+j*14,338),head if j < (9 if home else 5) else None,outline=head)
    if i==3:text(d,(184,333),'STAND BY  +' if home else 'UNLINK   //',14,head,anchor='rm')
    return im

def letter(im,i,ch,home=False,cipher=False):
    im=im.copy(); d=ImageDraw.Draw(im)
    ink=INK if home else PAIRS[i][1]
    f=font(158,'ariblk.ttf' if not cipher else 'consolab.ttf')
    l,t,r,b=d.textbbox((0,0),ch,font=f)
    d.text((100-(l+r)/2,163-(t+b)/2),ch,font=f,fill=ink)
    text(d,(100,260),f'{ord(ch):02X}  /  '+('SET' if home else '???' if cipher else 'LNK'),13,ink,anchor='mm')
    return im

def together(tiles):
    out=Image.new('RGB',(W,H))
    for i,tile in enumerate(tiles):out.paste(tile,(i*C,0))
    return out

old=[plate(i) for i in range(4)]
start=[letter(old[i],i,ch) for i,ch in enumerate('CYAC')]
end=[letter(plate(i,True),i,ch,True) for i,ch in enumerate('HOME')]
last=together(end)

def collapse(t):
    im=last.copy();d=ImageDraw.Draw(im)
    for i,tile in enumerate(start):
        a=max(0,min(1,(t-4-i*1.5)/15))
        width=4+round(196*(1-a*a*(3-2*a)))
        mid=C*i+100
        if a<1:
            box=((C-width)//2,0,(C-width)//2+width,H)
            im.paste(tile.crop(box),(mid-width//2,0))
            if a>0:
                d.line((mid-width//2,0,mid-width//2,H),INK,2)
                d.line((mid+width//2-1,0,mid+width//2-1,H),INK,2)
        else:
            h=round(180*max(0,1-max(t-25-i*.7,0)/5))
            if h:
                d.rectangle((mid-3,180-h,mid+2,180+h),BLUE)
                for y in (180-h,180+h):d.line((mid-8,y,mid+8,y),BLUE,3)
    return im

def message_frame(title,sub,phase=0):
    im=Image.new('RGB',(W,H),INK);d=ImageDraw.Draw(im)
    for y in range(0,H,18):d.line((0,y,W,y),'#1E2527',1)
    for x in range(0,W,40):d.line((x,0,x,H),'#1A2022',1)
    d.rectangle((0,0,W,48),LIME);d.rectangle((0,H-49,W,H),LIME)
    text(d,(18,24),'LINK RETURN // UNIVERSAL',14,INK)
    text(d,(W-18,24),f'{phase:02d}',14,INK,anchor='rm')
    d.line((18,48,W-18,48),MINT,1);d.line((18,H-49,W-18,H-49),MINT,1)
    # A scan line makes the hold feel like an in-game status frame, not a dialog.
    scan=90+(phase%5)*38
    d.rectangle((scan,64,scan+3,H-66),LIME)
    d.rectangle((scan-18,64,scan-15,H-66),'#55F077')
    fit=38 if len(title)>15 else 54
    text(d,(W//2,166),title,fit,LIME,'ariblk.ttf','mm')
    text(d,(W//2,234),sub,14,MINT,'consolab.ttf','mm')
    return im

def generic_source(phase=0):
    tiles=[letter(old[i],i,ch,cipher=True) for i,ch in enumerate('LNK_')]
    im=together(tiles);d=ImageDraw.Draw(im)
    d.rectangle((0,309,W,H),INK)
    text(d,(18,334),'LINK RETURN',14,LIME)
    text(d,(W-18,334),'SOURCE / CONTRACT-NEUTRAL',13,MINT,'consolab.ttf','rm')
    scan=20+(phase*31)%760
    d.rectangle((scan,52,scan+2,302),LIME)
    return im

def decode(t):
    """Generic v2: source glyphs -> LNK_RESTORE -> Welcome Home, User -> HOME.
    It deliberately contains no faction name, so the same return can release any house.
    """
    if t < 8:
        return generic_source(t)
    if t < 14:
        return message_frame('LNK_RESTORE','ROUTE RELEASE  /  RETURN TO CUSTOM',t-8)
    if t < 17:
        return message_frame('WELCOME HOME, USER','CUSTOM SURFACE  /  READY',t-14)
    if t < 20:
        # Keep the welcome frame in the handoff long enough to be read, then reveal HOME.
        return message_frame('WELCOME HOME, USER','HOME  /  00  /  CUSTOM',t-14)
    if t < 25:
        im=last.copy();d=ImageDraw.Draw(im)
        boundary=(t-20)*H//5
        d.rectangle((0,boundary,W,boundary+4),LIME)
        return im
    return last

def old_decode(t):
    tiles=[]
    for i in range(4):
        k=t-4-4*i
        if k<0:tile=start[i]
        elif k>=12:tile=end[i]
        else:
            ch='8/4#0%?X369+'[(k+3*i)%12]
            tile=letter(old[i],i,ch,cipher=True)
            shifted=tile.copy()
            for j in range(3):
                y=72+(j*53+21*k)%181
                shifted.paste(tile.crop((0,y,C,y+8)),(13 if j%2 else -9,y))
            tile=shifted
            if k>=6:
                boundary=(k-5)*H//7
                tile.paste(end[i].crop((0,0,C,boundary)),(0,0))
                ImageDraw.Draw(tile).rectangle((0,boundary,C,boundary+3),LIME)
        tiles.append(tile)
    return together(tiles)

if __name__=='__main__':
    for key,fn,count in [('collapse',collapse,34),('decode',decode,30)]:
        frames=[fn(n) for n in range(count)]
        assert frames[0].tobytes()==(together(start) if key=='collapse' else generic_source()).tobytes()
        assert frames[-1].tobytes()==last.tobytes()
        dst=OUT/('return-'+key+'.webp')
        frames[0].save(dst,save_all=True,append_images=frames[1:],duration=60 if key=='decode' else 40,loop=1,lossless=True,method=5)
        if key=='decode':
        # Keep a descriptive alias so the neutral handoff is not mistaken for a CyAc-only test.
            universal=OUT/'return-decode-universal.webp'; universal.write_bytes(dst.read_bytes())
        with Image.open(dst) as movie:
            movie.seek(movie.n_frames-1)
            assert movie.convert('RGB').tobytes()==last.tobytes()
            print(dst.name,dst.stat().st_size,'bytes',movie.n_frames,'frames',movie.info.get('loop'))
        proof=OUT.parents[1]/'.validation';proof.mkdir(exist_ok=True)
        frames[0].save(proof/('return-'+key+'.gif'),save_all=True,append_images=frames[1:],duration=([540]+[60]*(count-2)+[1100]) if key=='decode' else [540]+[40]*(count-2)+[1100],loop=0,optimize=True)
        if key=='decode':
            sheet=Image.new('RGB',(W*2,H*2))
            for j,n in enumerate((0,9,15,count-1)):sheet.paste(frames[n],((j%2)*W,(j//2)*H))
            sheet.save(OUT/'return-decode-phases.png',optimize=True)
    last.save(OUT/'return-home.webp',lossless=True)
    together(start).save(OUT/'return-link.webp',lossless=True)
