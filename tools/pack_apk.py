import zipfile, os, json, io
from PIL import Image
import sys
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(HERE)
# usage: python3 tools/pack_apk.py <original HIVE v3 apk> <icons dir from make_icons.py> <output unsigned apk>
SRC=sys.argv[1]
OUT=sys.argv[3]
DIST=os.path.join(ROOT,'dist')
ICON=sys.argv[2]
logo=Image.open(os.path.join(ROOT,'public','wise_logo.png')).convert('RGBA')

def splash(w,h):
    im=Image.new('RGBA',(w,h),(2,12,31,255))
    lw=int(min(w,h)*0.42); lh=int(lw*logo.height/logo.width)
    im.alpha_composite(logo.resize((lw,lh),Image.LANCZOS),((w-lw)//2,(h-lh)//2))
    b=io.BytesIO(); im.convert('RGB').save(b,'PNG',optimize=True); return b.getvalue()

zin=zipfile.ZipFile(SRC)
zout=zipfile.ZipFile(OUT,'w')
dens={'mdpi','hdpi','xhdpi','xxhdpi','xxxhdpi'}
for info in zin.infolist():
    n=info.filename
    if n.startswith('META-INF/') and (n.endswith(('.SF','.RSA','.EC','.DSA','.MF'))): continue
    if n.startswith('assets/public/'): continue
    data=zin.read(n)
    if n=='resources.arsc':
        assert data.count(b'HIVE')==1; data=data.replace(b'HIVE',b'WISE')
    elif n=='assets/capacitor.config.json':
        c=json.loads(data); c['appName']='WISE Home'; c['backgroundColor']='#020C1F'; c.setdefault('android',{})['backgroundColor']='#020C1F'
        data=json.dumps(c,indent='\t').encode()
    elif n.startswith('res/mipmap-') and n.endswith('.png'):
        d=n.split('/')[1].replace('mipmap-','').replace('-v4','')
        base=os.path.basename(n)[:-4]
        if d in dens and base in ('ic_launcher','ic_launcher_round','ic_launcher_foreground'):
            data=open(f'{ICON}/{base}_{d}.png','rb').read()
    elif n.endswith('/splash.png'):
        im=Image.open(io.BytesIO(data)); data=splash(*im.size)
    zi=zipfile.ZipInfo(n, date_time=info.date_time); zi.compress_type=info.compress_type; zi.external_attr=info.external_attr
    zout.writestr(zi,data)
for root,_,files in os.walk(DIST):
    for f in files:
        p=os.path.join(root,f); rel='assets/public/'+os.path.relpath(p,DIST).replace(os.sep,'/')
        zi=zipfile.ZipInfo(rel,date_time=(2026,12,14,0,0,0)); zi.compress_type=zipfile.ZIP_DEFLATED
        zout.writestr(zi,open(p,'rb').read())
zout.close()
print('ok', os.path.getsize(OUT))
