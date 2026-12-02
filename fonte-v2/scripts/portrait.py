import os,json,base64,io,statistics
from PIL import Image,ImageEnhance,ImageFilter
RAIZ=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC=os.path.join(RAIZ,'dados','fotos')
OUT=os.path.join(RAIZ,'dados','portraits.json')
W,H=48,60
def bb(im):return im.convert('L').point(lambda v:255 if v>24 else 0).getbbox()
def med(im,box):
    px=list(im.crop(box).getdata())
    return tuple(int(statistics.median(c[i] for c in px)) for i in range(3))
def hx(c):return '#%02x%02x%02x'%c
res={}
for f in sorted(os.listdir(SRC)):
    if not f.endswith('.png'):continue
    im=Image.open(os.path.join(SRC,f)).convert('RGB');b=bb(im)
    if not b:continue
    im=im.crop(b);w,h=im.size
    if w<100 or h<100:continue
    ch=int(h*.85);cw=min(int(ch*W/H),w);x0=(w-cw)//2;y0=int(h*.02)
    c=im.crop((x0,y0,x0+cw,y0+ch))
    skin=med(c,(int(cw*.42),int(ch*.40),int(cw*.58),int(ch*.52)))
    hair=med(c,(int(cw*.40),int(ch*.04),int(cw*.60),int(ch*.12)))
    c=ImageEnhance.Contrast(c).enhance(1.15);c=ImageEnhance.Color(c).enhance(1.2)
    c=c.resize((W*3,H*3),Image.LANCZOS).filter(ImageFilter.UnsharpMask(2,120,2))
    s=c.resize((W,H),Image.BOX).point(lambda v:(v>>3)<<3)
    q=s.quantize(colors=24,method=Image.Quantize.MAXCOVERAGE,dither=Image.Dither.NONE).convert('RGB')
    buf=io.BytesIO();q.save(buf,'PNG',optimize=True)
    res[f[:-4]]={'img':base64.b64encode(buf.getvalue()).decode(),'skin':hx(skin),'hair':hx(hair)}
json.dump(res,open(OUT,'w'))
print(len(res),'portraits',sum(len(v['img']) for v in res.values())//1024,'KB')
