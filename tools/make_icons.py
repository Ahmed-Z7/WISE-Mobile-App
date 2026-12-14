# usage: python3 tools/make_icons.py <output dir>
import sys, os
os.makedirs(sys.argv[1], exist_ok=True); os.chdir(sys.argv[1])
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
logo=Image.open(os.path.join(ROOT,'public','wise_logo.png')).convert('RGBA')
a=np.array(logo)[:,:,3]
reg=a[95:,0:480]; ys,xs=np.where(reg>20)
W=logo.crop((xs.min(), ys.min()+95, xs.max()+1, ys.max()+96))
def bgarr(S):
    yy,xx=np.mgrid[0:S,0:S]
    d=np.clip(np.sqrt((xx-S*0.5)**2+(yy-S*0.15)**2)/(S*1.1),0,1)
    c1=np.array([14,42,94]); c2=np.array([2,12,31])
    g=np.zeros((S,S,4),dtype=np.uint8); g[...,:3]=(c1*(1-d[...,None])+c2*d[...,None]).astype(np.uint8); g[...,3]=255
    return Image.fromarray(g,'RGBA')
def mark(im,S,scale):
    w=int(S*scale); h=int(w*W.height/W.width); m=W.resize((w,h),Image.LANCZOS)
    pos=((S-w)//2,(S-h)//2+int(S*0.015))
    gm=Image.new('RGBA',m.size,(79,195,255,0)); gm.putalpha(m.getchannel('A').point(lambda v:int(v*0.35)))
    glow=Image.new('RGBA',(S,S),(0,0,0,0)); glow.alpha_composite(gm,pos); glow=glow.filter(ImageFilter.GaussianBlur(S*0.035))
    im.alpha_composite(glow); im.alpha_composite(m,pos); return im
def icon(S, shape):
    im=Image.new('RGBA',(S,S),(0,0,0,0)); mask=Image.new('L',(S,S),0); dr=ImageDraw.Draw(mask)
    if shape=='round': dr.ellipse((0,0,S-1,S-1),fill=255)
    elif shape=='square': dr.rectangle((0,0,S,S),fill=255)
    else: dr.rounded_rectangle((0,0,S-1,S-1),radius=int(S*0.22),fill=255)
    im.paste(bgarr(S),(0,0),mask); return im
sizes={'mdpi':48,'hdpi':72,'xhdpi':96,'xxhdpi':144,'xxxhdpi':192}
for k,S in sizes.items():
    mark(icon(S*4,'rr'),S*4,0.58).resize((S,S),Image.LANCZOS).save(f'ic_launcher_{k}.png')
    mark(icon(S*4,'round'),S*4,0.56).resize((S,S),Image.LANCZOS).save(f'ic_launcher_round_{k}.png')
    F=int(S*108/48)
    mark(icon(F*4,'square'),F*4,0.58*66/108*1.12).resize((F,F),Image.LANCZOS).save(f'ic_launcher_foreground_{k}.png')
mark(icon(1024,'rr'),1024,0.58).save('preview_1024.png')
mark(icon(512,'square'),512,0.58*66/108*1.12).save('preview_adaptive.png')
