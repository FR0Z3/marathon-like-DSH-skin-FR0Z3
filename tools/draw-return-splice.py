"""Render the standalone 03B handoff with the skin's own type and HOME card.
Usage: python tools/draw-return-splice.py /path/to/ffmpeg  (Pillow, Python 3.10+)
No network, reference footage, profile or plugin runtime is used.
"""
from functools import lru_cache
from math import cos, sin, tau
from pathlib import Path
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'docs' / 'showcase'
PROOF = ROOT / '.validation'
FONT = ROOT / 'assets' / 'fonts'
S = 2
W, H = 800, 360
FPS, COUNT = 50, 120
INK = '#080e0f'
LIME = '#c5fa31'
WHITE = '#eef1df'
MINT = '#80efc4'
HOME = Image.open(OUT / 'return-home.webp').convert('RGB').resize((W*S, H*S), Image.Resampling.LANCZOS)


def clamp(v):
    return max(0, min(1, v))


def ease(v):
    v = clamp(v)
    return v*v*(3-2*v)


def xy(x, y):
    return round(S*x), round(S*y)


def box(d, x, y, w, h, fill):
    if w*S >= 1 and h*S >= 1:
        a, b = xy(x, y)
        c, e = xy(x+w, y+h)
        d.rectangle((a, b, c-1, e-1), fill)


def path(d, points, color, width=1):
    d.line([xy(x, y) for x, y in points], color, max(1, round(width*S)))


def plus(d, x, y, color, size=4):
    box(d, x-size, y, size*2+1, 1, color)
    box(d, x, y-size, 1, size*2+1, color)


@lru_cache(None)
def face(size, kind):
    file = {'grid':'eventide-grid.ttf', 'mono':'eventide-signal.ttf', 'cipher':'acid-cipher.otf'}[kind]
    return ImageFont.truetype(str(FONT / file), round(S*size))


def label(d, x, y, value, size, color, kind='mono', align='l'):
    f = face(size, kind)
    a,b,c,e = f.getbbox(value)
    px,py = xy(x, y)
    px -= {'l':a, 'c':(a+c)//2, 'r':c}[align]
    d.text((px, py-(b+e)//2), value, fill=color, font=f)


def field():
    im = Image.new('RGB', (W*S,H*S), INK)
    d = ImageDraw.Draw(im)
    for y in range(0, H, 10):
        for x in range(0, W, 10):
            box(d,x,y,1,1,'#20332d' if (x+y)%20 else '#1a2725')
    for y in range(30,H,60):
        for x in range(40,W,80):
            plus(d,x,y,'#31423a',1.5)
    return im


DARK = field()


@lru_cache(maxsize=4)
def orbit(phase):
    """A twisted bundle of signal traces, slowly slipping out of register."""
    im = DARK.copy()
    d = ImageDraw.Draw(im)
    rings = []
    # Project a ribbon wrapped around an inclined, asymmetric closed curve.
    for i in range(196):
        a = (i + phase*.13)*tau/196
        twist = a*1.5 + .45 + phase*.009
        r = 233 + 16*sin(3*a+.2)
        x0 = 430 + r*cos(a)
        y0 = 188 + r*.59*sin(a) - 108*cos(a)
        depth = sin(a) + .36*cos(a*2+.6)
        pts = []
        for j in range(65):
            angle = tau*j/64
            u,v = 108*cos(angle), 48*sin(angle)
            dx = u*cos(twist) - v*sin(twist)
            dz = u*sin(twist) + v*cos(twist)
            pts.append((x0 + dx*cos(a) + .15*dz, y0 + dx*(.59*sin(a)-.46*cos(a)) + .85*dz))
        rings.append((depth,i,pts))
    for z,i,pts in sorted(rings):
        light = clamp((z+1.3)/2.35)
        glow = (.48 + .52*cos(i*.069 - phase*.033))**2
        lum = .15 + .64*light + .32*glow
        color = (min(255,int(12+130*lum*glow)), min(255,int(42+184*lum)), min(255,int(87+120*lum-106*glow)))
        d.polygon([xy(*p) for p in pts],fill=(6,19+int(17*light),27+int(21*light)))
        path(d,pts,WHITE if i%39 == 0 else color,1 if i%7 else 1.8)
        if i%7 == 0:
            path(d,pts[8:17],LIME,2)
    for y in range(1,H,3):
        box(d,0,y,W,.5,'#091615')
    return im


def shuttle(d, x, y, size, color, inverted=False):
    # Four bars link the source and destination marks.
    for j in range(4):
        a = [0, 2, 4, 2][j] if not inverted else [2, 4, 2, 0][j]
        box(d,x+(a-6)*size,y+(j*3-5.5)*size,(12-a*2)*size,2*size,color)


def telemetry(d, frame, local=False):
    color = LIME if local else WHITE
    # Keep the readouts clear of the moving signal underneath.
    box(d,694,16,93,26,INK)
    box(d,16,320,151,22,INK)
    shuttle(d, 31, 29, 1.6, color,local)
    label(d,52,29,'LOCAL' if local else 'UPLINK',12,color,'grid')
    box(d,122,24,1,10,'#697b75')
    label(d,135,29,'01' if local else '04',11,color)
    for i in range(16):
        h = 4 + ((i*13 + frame//3)%7) * 1.45
        box(d, 703+i*5, 35-h, 2, h, color if i<12 else '#596f62')
    for i in range(13):
        y = 66+i*19
        width = 9 if i%3==0 else 3
        for x in [0,W-width]:
            box(d,x,y,width,1,'#789184')
    label(d,24,331,'DSH',11,color,'grid')
    box(d,61,330,32,1,'#64756c')
    label(d,102,331,'USER  /  00' if local else 'EXTERNAL',10,color)
    for i in range(4):
        box(d,716+i*16,328,12,6,color if i < (4 if local else 1+(frame//5)%4) else '#424e4c')


def strip_text(d, phrase, frame, start, y, size, pitch, color, kind='mono'):
    # Resolve glyphs in batches. Fixed slots keep the label still during decoding.
    for i,ch in enumerate(phrase):
        if ch==' ':
            continue
        delay = frame-start-i//2
        x = W/2 + (i-(len(phrase)-1)/2)*pitch
        if delay < 0:
            box(d,x-3,y-1,6,2,color)
        elif delay < 3:
            label(d,x,y,chr(65+(i*7+frame)%26),size*.64,color,'cipher','c')
        else:
            label(d,x,y+(size*.40 if ch=='_' else size*.14 if ch==',' else 0),ch,size,color,kind,'c')


def restore_strip(im, frame):
    d = ImageDraw.Draw(im)
    # A small joint splits into a pair of wings; the old picture remains visible.
    p = ease((frame-8)/12)
    wing = ease((frame-19)/15)
    left = round(379 - p*182 - wing*205)
    right = W-left
    cy = 180
    height = int(12+38*ease((frame-5)/5)+14*p)
    top = cy-height/2
    if frame>=42:
        top += 5*ease((frame-42)/6)
        height -= 10*ease((frame-42)/6)
    box(d,left-3,top-3,right-left+6,height+6,INK)
    box(d,left,top,right-left,height,LIME)
    if frame < 12:
        shuttle(d,400,180,min(2.2,height/16),INK)
        return
    # Ink rims, signal teeth and a clipped terminal repeat the four lane motif.
    if left<196:
        for side in (0,1):
            x = 189 if side==0 else 609
            box(d,x,top,2,height,INK)
            for i in range(23):
                u = 179-i*8
                if u < left+4:
                    break
                u = u if side==0 else 798-u
                h = 4+(i%4==0)*6
                box(d,u,top,1.5,h,INK)
                box(d,u,top+height-h,1.5,h,INK)
            if left<130:
                shuttle(d,148 if side==0 else 652,cy,1.8,INK,side==1)
        if left<83:
            for i in range(4):
                box(d,88+i*6,cy-7,3,14,INK if i<(frame//3)%5 else '#8db31e')
                box(d,691+i*6,cy-7,3,14,INK if i>=3-(frame//3)%5 else '#8db31e')
    if frame < 19:
        for k in range(-5,6):
            if abs(k)*33+15 < 400-left:
                label(d,400+k*33,cy,chr(75+k+(frame%4)),24,INK,'cipher','c')
    else:
        strip_text(d,'LNK_RESTORE',frame,17,cy,42,33,INK)
    # Tiny traces connect the original surface with the newly claimed band.
    if 17<=frame<47:
        for x in (191,609):
            length = round(9+23*ease((frame-17)/6)-21*ease((frame-33)/10))
            for sign in (-1,1):
                box(d,x,cy-35-length if sign<0 else cy+35,1,length,LIME)
                plus(d,x,cy+sign*(35+length),LIME,2)


def welcome(im, frame):
    d=ImageDraw.Draw(im)
    p = ease((frame-47)/8)
    # The original strip peels open. USER keeps the solid ink backing.
    for sign in (-1,1):
        y = 180 + sign*(28+p*19)
        box(d,0,y,W,1,LIME if frame<56 else '#425138')
        for i in range(4):
            box(d, 63+i*8, y-(2 if sign<0 else 0), 5, 3, LIME)
            box(d, 708+i*8, y-(2 if sign<0 else 0), 5, 3, LIME)
    # Collapse the right edge of the strip into a highlighted USER tab.
    if frame<54:
        shrink=ease((frame-47)/7)
        box(d,540*shrink,153,800-652*shrink,54,LIME)
        for i in range(4):
            box(d, 32+i*132+shrink*116, 204-i*3, 90*(1-shrink), 2,LIME)
        return
    label(d,400,111,'RETURN     /     00',11,LIME,'mono','c')
    box(d,540,153,148,54,LIME)
    # The welcome has a deliberately tighter, proportional setting than the code.
    f=face(40,'grid')
    words=[('WELCOME HOME,',112,WHITE),('USER',614-f.getlength('USER')/(2*S),INK)]
    # Align every glyph to a shared baseline, including the comma's descender.
    for word,x,color in words:
        for i,ch in enumerate(word):
            if ch==' ':
                continue
            left=x+f.getlength(word[:i])/S
            if frame-54 >= (i//2 if color==WHITE else 3+i//2):
                d.text(xy(left,194),ch,font=f,fill=color,anchor='ls')
            else:
                label(d,left+f.getlength(ch)/(2*S),180,chr(65+(i+frame)%26),24,color,'cipher','c')
    for i in range(4):
        x=374+14*i
        box(d,x,251,10,3,LIME if frame>=55+2*i else '#31463b')


def frame_at(n):
    if n>=98:
        return HOME.copy()
    # Freeze the old signal after the status strip takes over.
    if n<47:
        im=orbit(min(n,21)).copy()
        if n>=16:
            x=round((W-4)*clamp((n-16)/28))
            if x:
                im.paste(DARK.crop((0,0,x*S,H*S)))
            # Narrow slices of signal lag the main wipe, then settle before the end.
            for i in range(12):
                y = (i*89+23)%H
                offset = int((15+i%4*12)*clamp((44-n)/5))
                if offset and x+offset<W:
                    im.paste(DARK.crop((x*S,y*S,(x+offset)*S,(y+3+i%6)*S)),(x*S,y*S))
            d=ImageDraw.Draw(im)
            box(d,x,0,4,H,LIME)
            box(d,x-7,0,1,H,MINT)
        telemetry(ImageDraw.Draw(im), n)
        if n>=5:
            restore_strip(im,n)
        return im
    im=DARK.copy()
    telemetry(ImageDraw.Draw(im),min(n,75),True)
    welcome(im,min(n,75))
    if n>=76:
        y=round((H-4)*clamp((n-76)/19))
        if y:
            im.paste(HOME.crop((0,0,W*S,y*S)))
        d=ImageDraw.Draw(im)
        box(d,0,y-1,W,6,INK)
        box(d,0,y,W,4,LIME)
    return im


def render(ffmpeg):
    PROOF.mkdir(exist_ok=True)
    cmd=[ffmpeg,'-nostdin','-v','error','-y','-f','rawvideo','-pixel_format','rgb24',
         '-video_size',f'{W*S}x{H*S}','-framerate',str(FPS),'-i','pipe:0','-an',
         '-c:v','libx264','-preset','medium','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart',
         str(OUT/'return-splice.mp4')]
    proof=Image.new('RGB',(W*2,H*3))
    samples=[3,21,32,68,84,119]
    small=[]
    with subprocess.Popen(cmd,stdin=subprocess.PIPE) as proc:
        for n in range(COUNT):
            frame=frame_at(n)
            proc.stdin.write(frame.tobytes())
            scaled=frame.resize((W,H), Image.Resampling.LANCZOS)
            small.append(scaled)
            if n in samples:
                j=samples.index(n)
                proof.paste(scaled,(W*(j%2),H*(j//2)))
    if proc.returncode:
        raise SystemExit(proc.returncode)
    proof.save(PROOF/'return-splice-frames.png')
    small[43].save(OUT/'return-splice-poster.png',optimize=True)
    small[0].save(PROOF/'return-splice.webp',save_all=True,append_images=small[1:],duration=1000//FPS,
                  loop=1,quality=88,method=4)


if __name__=='__main__':
    render(sys.argv[1] if len(sys.argv)>1 else 'ffmpeg')
