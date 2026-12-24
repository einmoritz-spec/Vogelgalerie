# Gezeichnete Testbilder. Echte Fotos gehören nicht ins Repo.
from PIL import Image, ImageDraw, ImageFilter
import math,os,sys
Z=sys.argv[1] if len(sys.argv)>1 else '/tmp/testbilder'; os.makedirs(Z,exist_ok=True)
def bg(c1,c2,W=1600,H=1100):
    im=Image.linear_gradient('L').resize((W,H)); a=Image.new('RGB',(W,H),c1); b=Image.new('RGB',(W,H),c2); return Image.composite(a,b,im)
def falter():
    im=bg((120,150,90),(60,90,50)); d=ImageDraw.Draw(im); cx,cy=800,560
    for s in (-1,1):
        d.polygon([(cx,cy-30),(cx+s*420,cy-300),(cx+s*460,cy-160),(cx+s*330,cy+20),(cx,cy+30)],fill=(170,60,30)); d.polygon([(cx,cy),(cx+s*320,cy+10),(cx+s*330,cy+200),(cx+s*180,cy+280),(cx,cy+80)],fill=(140,45,25)); x=cx+s*340; d.ellipse([x-60,cy-230,x+60,cy-110],fill=(40,60,150),outline=(240,220,90),width=14); x=cx+s*220; d.ellipse([x-45,cy+110,x+45,cy+200],fill=(30,50,140),outline=(230,210,120),width=10)
    d.ellipse([cx-28,cy-130,cx+28,cy+190],fill=(35,25,20)); d.line([(cx,cy-120),(cx-80,cy-260)],fill=(30,20,15),width=7); d.line([(cx,cy-120),(cx+80,cy-260)],fill=(30,20,15),width=7); return im
def kaefer():
    im=bg((190,200,170),(120,140,100)); d=ImageDraw.Draw(im); d.ellipse([560,360,1040,760],fill=(190,30,20)); d.ellipse([980,470,1130,650],fill=(25,20,20)); d.line([(560,560),(1000,560)],fill=(30,10,10),width=8)
    for x,y in((700,450),(820,430),(900,490),(700,660),(820,690),(900,630)): d.ellipse([x-32,y-32,x+32,y+32],fill=(20,15,15))
    for x in (650,800,950): d.line([(x,740),(x-30,850)],fill=(20,15,15),width=14)
    return im
def blume():
    im=bg((130,170,200),(90,130,80),1100,1600); d=ImageDraw.Draw(im); d.line([(550,1450),(560,1000),(540,520)],fill=(60,110,40),width=22); d.polygon([(550,1200),(780,1080),(700,1180)],fill=(70,130,45)); d.polygon([(550,1050),(320,930),(400,1040)],fill=(70,130,45))
    for k in range(6): a=k*math.pi/3; x,y=545+150*math.cos(a),420+130*math.sin(a); d.ellipse([x-120,y-110,x+120,y+110],fill=(210,35+k*3,25))
    d.ellipse([485,360,605,480],fill=(25,20,25)); return im
def libelle():
    im=bg((100,140,110),(70,110,80)); d=ImageDraw.Draw(im); d.rounded_rectangle([420,540,1180,575],15,fill=(40,120,200)); d.ellipse([1150,500,1260,610],fill=(30,70,140))
    for y in(-1,1): d.polygon([(1080,555),(860,555+y*300),(760,555+y*270),(1010,555)],fill=(210,220,230)); d.polygon([(1000,555),(760,555+y*230),(690,555+y*180),(940,555)],fill=(200,212,222))
    return im
for n,f in {'Tagpfauenauge_01':falter,'Siebenpunkt Gispersleben':kaefer,'Klatschmohn 2025-06-14':blume,'IMG_7':libelle}.items(): f().filter(ImageFilter.GaussianBlur(1)).save(f'{Z}/{n}.jpg',quality=92)
