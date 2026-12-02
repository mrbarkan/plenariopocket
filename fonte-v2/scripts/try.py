from PIL import Image,ImageEnhance,ImageFilter
import sys
def bb(im):return im.convert('L').point(lambda v:255 if v>24 else 0).getbbox()
im=Image.open(sys.argv[1]).convert('RGB');im=im.crop(bb(im))
out=Image.new('RGB',(4*200,260),'#111')
for i,(W,H,top,cols) in enumerate([(40,52,.8,20),(48,60,.85,24),(48,60,.72,28),(56,70,.78,32)]):
    w,h=im.size;ch=int(h*top);cw=int(ch*W/H);cw=min(cw,w);x0=(w-cw)//2
    c=im.crop((x0,int(h*0.02),x0+cw,int(h*0.02)+ch))
    c=ImageEnhance.Contrast(c).enhance(1.15);c=ImageEnhance.Color(c).enhance(1.2)
    c=c.resize((W*3,H*3),Image.LANCZOS).filter(ImageFilter.UnsharpMask(2,120,2))
    s=c.resize((W,H),Image.BOX).point(lambda v:(v>>3)<<3)
    q=s.quantize(colors=cols,method=Image.Quantize.MAXCOVERAGE,dither=Image.Dither.NONE).convert('RGB')
    z=q.resize((int(W*180/W),int(H*180/W)),Image.NEAREST)
    out.paste(z,(i*200+10,10))
out.save(sys.argv[2])
