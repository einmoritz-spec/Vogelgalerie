# Ersatz für den Kartendienst beim Testen (KARTE_TEST in .dev.vars): zeichnet in jede Kachel dieselbe erfundene Gegend. start.sh startet ihn.
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import json
def v(n):
    b=b''
    while True:
        if n<128: return b+bytes([n])
        b+=bytes([n&127|128]);n>>=7
feld=lambda f,d:v(f<<3|2)+v(len(d))+d
zz=lambda n:n*2 if n>=0 else -n*2-1
def geo(p,zu):
    x=y=0;b=b''
    for i,(a,c) in enumerate(p):
        if i==0:b+=v(9)
        elif i==1:b+=v((len(p)-1)<<3|2)
        b+=v(zz(a-x))+v(zz(c-y));x,y=a,c
    return b+(v(15) if zu else b'')
def ebene(name,l):
    K=[];W=[];F=b''
    for art,m,p in l:
        t=b''
        for k,w in m.items():
            if k not in K:K.append(k)
            if w not in W:W.append(w)
            t+=v(K.index(k))+v(W.index(w))
        F+=feld(2,feld(2,t)+v(3<<3)+v(art)+feld(4,geo(p,art==3)))
    return feld(3,feld(1,name.encode())+F+b''.join(feld(3,k.encode()) for k in K)+b''.join(feld(4,feld(1,w.encode()) if isinstance(w,str) else v(4<<3)+v(w)) for w in W)+v(5<<3)+v(4096)+v(15<<3)+v(2))
K=(ebene('landcover',[(3,{'class':'wood'},[(200,200),(1700,300),(1500,1500),(300,1300)]),(3,{'class':'wetland'},[(2300,2600),(3300,2500),(3200,3300)])])
 +ebene('water',[(3,{'class':'lake'},[(2100,500),(3300,400),(3600,1300),(2500,1600)])])+ebene('waterway',[(2,{'class':'river'},[(-60,2100),(1500,2300),(2700,1900),(4160,2100)])])
 +ebene('transportation',[(2,{'class':'primary'},[(-60,1800),(4160,1750)]),(2,{'class':'minor'},[(1900,-60),(1800,1780),(1950,4160)]),(2,{'class':'path'},[(300,3900),(1200,2700),(3700,3000)])])
 +ebene('building',[(3,{},[(1500,2700),(1650,2700),(1650,2820),(1500,2820)])])+ebene('transportation_name',[(2,{'class':'primary','name':'Teststraße'},[(300,1795),(3900,1752)])])
 +ebene('place',[(1,{'class':'village','name':'Musterdorf','rank':5},[(1300,2500)])])+ebene('water_name',[(1,{'class':'lake','name':'Prüfsee'},[(2850,950)])]))
class H(BaseHTTPRequestHandler):
    def do_GET(s):
        p=s.path;d=json.dumps({'tiles':[f'http://{s.headers["host"]}/stand/{{z}}/{{x}}/{{y}}.pbf']}).encode() if p=='/planet' else K;s.send_response(200);s.send_header('content-length',str(len(d)));s.end_headers();s.wfile.write(d)
    def log_message(s,*a):print(s.path,flush=True)
ThreadingHTTPServer(('127.0.0.1',9001),H).serve_forever()
